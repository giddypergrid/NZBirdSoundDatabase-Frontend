/* Finds birds from a description, inside the browser. The file in public/search is made in nz-bird-sound/text-search/model,
   where engine.py holds the same steps in Python. A change to one needs the same change to the other. */
const FILE = `${process.env.PUBLIC_URL ?? ''}/search/words-v1.json`;   // browsers keep it for 30 days, so a new file needs a new name

interface Packed { n: string; bird: string; w: string; scale: number }
interface Mix { kw: number; lin: number; prior: number; group: number }
interface WordFile {
  birds: string[]; words: string[]; also: Record<string, string>; stop: string; known: string; colours: string; parts: string; kinds: string;
  feats: string; kw: Packed; lin: Packed; bias: number[]; prior: number[]; groups: number[]; storyWords: number; names: Record<string, number[]>; mix: Mix;
}

const setOf = (text: string) => new Set(text.split(' '));
const bytes = (base64: string) => Uint8Array.from(atob(base64), c => c.charCodeAt(0));

// ==================== Words ====================

const tokens = (text: string) =>
  (text.normalize('NFD').replace(/[\u0300-\u036f'\u2018\u2019`]/g, '').toLowerCase().match(/[a-z0-9]+|[.,;:!?\n]/g) ?? [])
    .map(t => (/[;:!?\n]/.test(t) ? '.' : t));

/** Typing errors between two words, a swap of neighbours counts as one. */
const distance = (a: string, b: string, most: number) => {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1);
      row.push(v);
    }
    before = last; last = row;
  }
  return last[b.length];
};

const makeWords = (d: WordFile) => {
  const term = new Map<string, string>(), order: string[] = [];
  d.words.forEach(line => { const ws = line.split(' '); ws.forEach(w => { term.set(w, ws[0]); order.push(w); }); });
  const also = new Map(Object.entries(d.also));
  const stop = setOf(d.stop), known = setOf(d.known), colours = setOf(d.colours), parts = setOf(d.parts), kinds = setOf(d.kinds);

  /** The word itself when known, else the nearest known word, else the word itself. */
  const fix = (w: string) => {
    if (term.has(w) || stop.has(w) || known.has(w) || w.length < 4 || /^[0-9]/.test(w)) return w;
    const end = ['s', 'es', 'ed', 'ing', 'ish', 'y'].find(e => w.endsWith(e) && term.has(w.slice(0, -e.length)));
    if (end) return w.slice(0, -end.length);
    let best = w.length > 6 ? 3 : 2, out = w;
    order.forEach(c => {
      if (c.length < 4 || Math.abs(c.length - w.length) >= best) return;
      const n = distance(w, c, best - 1);
      if (n < best && (n === 1 || c[0] === w[0])) { best = n; out = c; }
    });
    return out;
  };

  /** Single words, neighbouring pairs (red_bill) and colours tied to a part (bill:red). */
  const features = (words: string[]) => {
    const found = new Set<string>();
    const tie = (part: string, colour: string) => { found.add(`${part}:${colour}`); if (also.has(colour)) found.add(`${part}:${also.get(colour)}`); };
    let last = '', waiting: string[] = [], openPart = '', held: string[] = [], afterPart = false, gap = 0;
    words.forEach(w => {
      if (w === '.') { last = ''; waiting = []; openPart = ''; held = []; afterPart = false; gap = 0; return; }
      if (w === 'but' || w === 'with') { waiting = []; openPart = ''; afterPart = false; }
      if (w === ',' || stop.has(w)) return;
      const t = term.get(w);
      if (!t) { last = ''; gap++; afterPart = false; return; }
      found.add(t);
      if (also.has(t)) found.add(also.get(t) as string);
      if (last) found.add(`${last}_${t}`);
      last = t;
      if (colours.has(t)) {
        gap = 0; afterPart = false;
        if (openPart) tie(openPart, t); else waiting.push(t);
      } else if (parts.has(t) || kinds.has(t)) {
        const part = parts.has(t) ? t : 'bird';
        held = waiting.length ? waiting : afterPart ? held : [];
        held.forEach(c => tie(part, c));
        openPart = held.length ? '' : part; waiting = []; afterPart = true; gap = 0;
      } else {
        gap++; afterPart = false;
        if (gap > 3) { waiting = []; openPart = ''; }
      }
    });
    return Array.from(found);
  };
  const bare = (words: string[]) => words.filter(w => w !== '.' && w !== ',' && !stop.has(w)).map(w => term.get(w) ?? w).join(' ');
  return { bare, clean: (text: string) => tokens(text).map(t => (t === '.' || t === ',' ? t : fix(t))), features };
};

/** Weights per word and bird, most of them zero. */
const makeTable = (p: Packed, birds: number) => {
  const n = bytes(p.n), bird = bytes(p.bird), w = new Int8Array(bytes(p.w).buffer), start = [0];
  n.forEach((c, i) => start.push(start[i] + c));
  const top = Array.from(n, (_, i) => p.scale * w.subarray(start[i], start[i + 1]).reduce((a, b) => Math.max(a, b), 0));
  const score = (ids: number[]) => {
    const out: number[] = new Array(birds).fill(0);
    ids.forEach(i => { for (let k = start[i]; k < start[i + 1]; k++) out[bird[k]] += w[k] * p.scale; });
    return out;
  };
  return { score, most: (ids: number[]) => ids.reduce((a, i) => a + top[i], 0) };
};

const logSoftmax = (x: number[]) => {
  const top = Math.max(...x), sum = Math.log(x.reduce((a, v) => a + Math.exp(v - top), 0));
  return x.map(v => v - top - sum);
};

// ==================== Search ====================

export const makeSearch = (d: WordFile) => {
  const words = makeWords(d), feat = new Map<string, number>(); d.feats.split(' ').forEach((w, i) => feat.set(w, i));
  const kw = makeTable(d.kw, d.birds.length), lin = makeTable(d.lin, d.birds.length), m = d.mix;
  const idsOf = (list: string[]) => words.features(list).map(w => feat.get(w)).filter(i => i !== undefined) as number[];

  /** A long story keeps the clauses that say most about a bird, in their own order, so that talk about the day does not count. */
  const shorten = (list: string[]) => {
    if (list.length <= d.storyWords) return list;
    const clauses: string[][] = [[]];
    list.forEach(w => {
      const c = clauses[clauses.length - 1];
      c.push(w);
      if (w === '.' || (w === ',' && c.length > 8) || c.length >= 24) clauses.push([]);
    });
    const worth = clauses.map(c => Math.round(kw.most(idsOf(c)) / (c.length + 4) * 1e6) / 1e6), keep = new Set<number>();
    let n = 0;
    clauses.map((_, i) => i).sort((p, q) => worth[q] - worth[p] || p - q).forEach(i => {
      if (n + clauses[i].length <= d.storyWords) { keep.add(i); n += clauses[i].length; }
    });
    return clauses.filter((_, i) => keep.has(i)).reduce((a, c) => a.concat(c), []);
  };

  /** All birds, the best match first. Keywords, learned word weights and how often a bird is seen each have a say. */
  return (text: string) => {
    const list = shorten(words.clean(text)), ids = idsOf(list);
    const a = kw.score(ids), most = kw.most(ids) || 1, b = logSoftmax(lin.score(ids).map((v, i) => v + d.bias[i]));
    const named = d.names[words.bare(list)] ?? [];   // somebody typed exactly this name
    const score = d.birds.map((_, i) => m.kw * a[i] / most + m.lin * b[i] + m.prior * d.prior[i] - (d.groups.includes(i) ? m.group : 0) + (named.includes(i) ? 100 : 0))
      .map(v => Math.round(v * 1e6) / 1e6);
    return d.birds.map((bird, i) => ({ bird, i })).sort((p, q) => score[q.i] - score[p.i] || p.i - q.i).map(p => p.bird);
  };
};

/** The host answers a missing file with the home page, so the type is checked. A bad copy the browser has kept is fetched again once. */
const get = async (cache: RequestCache) => {
  const r = await fetch(FILE, { cache });
  if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) throw new Error('The search file did not load');
  return makeSearch(await r.json());
};

let loading: Promise<ReturnType<typeof makeSearch>> | null = null;

/** Loads the word file once and gives the search. */
export const loadDescribeSearch = () => {
  loading = loading ?? get('default').catch(() => get('reload'));
  loading.catch(() => { loading = null; });
  return loading;
};
Object.assign(window, { loadDescribeSearch });   // lets text-search/model/browser_rank.mjs ask the finished site for its order

/** Used when the word file does not load. Counts the words of the description that a bird's own text on the site has as well. */
export const countWords = (text: string, birds: { eBird: string; text: string }[]) => {
  const wanted = Array.from(new Set(tokens(text).filter(w => w.length > 2)));
  return birds.map(b => { const own = new Set(tokens(b.text)); return { bird: b.eBird, n: wanted.filter(w => own.has(w)).length }; })
    .filter(b => b.n).sort((p, q) => q.n - p.n).map(b => b.bird);
};
