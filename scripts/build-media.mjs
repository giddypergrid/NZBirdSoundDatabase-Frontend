// Copies the checked photos and clips into public/birds and writes the small index the pages read.
//   node scripts/build-media.mjs <photos folder> <audio folder>
// The photos folder holds bird_pic/ and manifest.json. The audio folder holds clips/, clips.json and new_species.json.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [photoDir, audioDir] = process.argv.slice(2).map(p => resolve(p));
if (!audioDir) throw new Error('Usage: node scripts/build-media.mjs <photos folder> <audio folder>');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'birds');
const read = file => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);

const photos = read(join(photoDir, 'manifest.json')) ?? {};
const clips = read(join(audioDir, 'clips.json')) ?? {};
const added = read(join(audioDir, 'new_species.json')) ?? [];

// Left out of the site, a second copy of the skylark and two birds that do not live in New Zealand.
for (const code of ['brnsku3', 'blkoys', 'spocra1']) {
  delete photos[code];
  delete clips[code];
}

rmSync(out, { recursive: true, force: true });
const problems = [];
let bytes = 0;
const copy = (from, to) => {
  if (!existsSync(from)) { problems.push(`missing ${from}`); return false; }
  copyFileSync(from, to);
  bytes += statSync(to).size;
  return true;
};

const index = {};
for (const code of [...new Set([...Object.keys(photos), ...Object.keys(clips)])].sort()) {
  if (!photos[code]?.photos.length && !clips[code]?.length) continue;
  const dir = join(out, code);
  mkdirSync(dir, { recursive: true });
  const info = { photos: [], clips: [] };
  for (const p of photos[code]?.photos ?? []) {
    const n = info.photos.length;
    if (!p.photographer || !p.licence || !p.source_url) problems.push(`no credit for ${code} photo ${p.index}`);
    const from = join(photoDir, 'bird_pic', code);
    if (copy(join(from, `${p.index}.jpg`), join(dir, `${n}.jpg`)) && copy(join(from, 'thumb', `${p.index}.jpg`), join(dir, `t${n}.jpg`)))
      info.photos.push({ w: p.width, h: p.height, focus: p.focus ?? [0.5, 0.5], by: p.photographer, lic: p.licence, licUrl: p.licence_url, src: p.source_url });
  }
  for (const c of clips[code] ?? []) {
    const n = info.clips.length;
    if (!c.by || !c.lic) problems.push(`no credit for ${code} clip ${c.file}`);
    if (copy(join(audioDir, 'clips', code, c.file), join(dir, `${n}.mp3`)))
      info.clips.push({ label: c.label, secs: c.secs, by: c.by, lic: c.lic, licUrl: c.licUrl, src: c.src });
  }
  writeFileSync(join(dir, 'info.json'), JSON.stringify(info));
  index[code] = [info.photos.length, info.clips.length, ...(info.photos[0]?.focus ?? [])];
}

// A new species needs a photo and a clip to be listed.
const species = added
  .filter(s => index[s.eBird]?.[0] && index[s.eBird]?.[1])
  .map(({ eBird, common_name, scientific_name, extra_name, description, sound_description, naughty_description }) =>
    ({ eBird, common_name, scientific_name, extra_name, description, sound_description, naughty_description }));
mkdirSync(join(root, 'src', 'data'), { recursive: true });
writeFileSync(join(root, 'src', 'data', 'media.json'), JSON.stringify(index));
writeFileSync(join(root, 'src', 'data', 'newSpecies.json'), JSON.stringify(species, null, 1));

console.log(`${Object.keys(index).length} birds, ${Object.values(index).reduce((n, [p]) => n + p, 0)} photos, ${Object.values(index).reduce((n, [, c]) => n + c, 0)} clips, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(`${species.length} of ${added.length} new species listed`);
if (problems.length) { console.log(problems.join('\n')); process.exitCode = 1; }
