import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { SHEEP } from 'data/sprites';
import { birdName, clock } from 'helpers/birds';
import { Bird } from 'types/bird';
import Pixels, { letters, useBeat } from './Pixels';
import { usePlayer } from './Player';
import Singer from './Singer';

// Pixel birds on a farm fence, in the manner of early 2000s pixel art pages.

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

// The Southern Alps, drawn as steps.
const RIDGE = (() => {
  const w = 440, rows = 32;
  const peaks = [[14, 20], [46, 29], [80, 18], [112, 25], [150, 17], [186, 20], [222, 31], [258, 21], [290, 27], [326, 19], [360, 30], [396, 22], [428, 26]];
  const height = Array.from({ length: w }, (_, x) => Math.max(8, ...peaks.map(([p, h]) => h - Math.floor(Math.abs(x - p) * 0.7))));
  const snowLine = (x: number) => 19 + [0, 1, 2, 2, 1, 0, 1][Math.floor(x / 2) % 7];
  return Array.from({ length: rows }, (_, y) => height.map((h, x) => {
    const up = rows - y;
    return up > h ? '.' : up >= snowLine(x) ? 's' : 'm';
  }).join(''));
})();

// The finish line, a chequered post with a wider line painted on the grass below it. Both are cut to length in the CSS.
const chequer = (width: number, height: number) => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (__, x) => ((x >> 1) + (y >> 1)) % 2 ? 'w' : 'k').join(''));
const POST = ['.rrrr.', 'rrrrrr', '.rrrr.', ...chequer(6, 104)];
const PAINT = chequer(10, 30);
const SIGN = letters('SING');
const INK = { k: '#1d2b36', w: '#ffffff', r: '#d9422b', '1': '#1d2b36' };

// Left to right along the wire. Phones put the first four on the top wire and the rest on the one below.
const LINEUP = ['tui1', 'kea1', 'nezfan1', 'morepo2', 'nibkiw1', 'litpen1', 'purswa6'];
const TOP = 4;
const SHORT: Record<string, string> = { nibkiw1: 'Kiwi', litpen1: 'Penguin' };
const place = (id: string): Vars => {
  const i = LINEUP.indexOf(id);
  const row = i < TOP ? 0 : 1;
  return { '--i': i / (LINEUP.length - 1), '--row': row, '--col': row ? (i - TOP) / (LINEUP.length - TOP - 1) : i / (TOP - 1) };
};

// What the pointer has hold of. `dx` and `dy` are from the pointer to the bird's top left corner.
type Grip = { id: string; pointer: number; bird: Element; startX: number; startY: number; dx: number; dy: number; x: number; y: number; moved: boolean; ready: boolean };
const DRAG_FROM = 6;
const between = (low: number, n: number, high: number) => Math.max(low, Math.min(n, high));

const Scene: React.FC<{ birds: Bird[] }> = ({ birds }) => {
  const { eBird: singing, clip, status, seconds, toggle, start, prepare } = usePlayer();
  const scene = useRef<HTMLElement>(null);
  const post = useRef<HTMLDivElement>(null);
  const grip = useRef<Grip | null>(null);
  const dragged = useRef(false);
  const [held, setHeld] = useState('');
  const [crossed, setCrossed] = useState('');

  const active = status !== 'idle' && clip === 0 && LINEUP.includes(singing) ? singing : '';
  const speaker = birds.find(b => b.eBird === active);
  const rest = birds.length - LINEUP.length;
  const spot = (id: string) => (held === id ? 'hand' : crossed === id && active === id ? 'line' : 'wire');
  const flag = useBeat(!!active && crossed === active, [1, 2], 180);

  // When the song ends, or another bird takes over, the bird at the line goes back to its place.
  useEffect(() => { if (crossed && crossed !== active) setCrossed(''); }, [crossed, active]);

  const grab = (id: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (e.button !== 0 || !e.isPrimary) return;
    const bird = e.currentTarget.querySelector('.bird');
    if (!bird) return;
    const box = bird.getBoundingClientRect();
    // A finger covers a small bird, so lift the bird clear of it.
    const lift = e.pointerType === 'mouse' ? 0 : 26;
    grip.current = { id, pointer: e.pointerId, bird, startX: e.clientX, startY: e.clientY, dx: e.clientX - box.left, dy: e.clientY - box.top + lift, x: 0, y: 0, moved: false, ready: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const drag = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g || g.pointer !== e.pointerId || !scene.current || !post.current) return;
    const far = Math.max(Math.abs(e.clientX - g.startX), e.pointerType === 'mouse' ? Math.abs(e.clientY - g.startY) : 0);
    if (!g.moved && far < DRAG_FROM) return;
    const line = post.current.getBoundingClientRect();
    const lineX = line.left + line.width / 2;
    if (!g.moved) {
      g.moved = dragged.current = true;
      g.ready = g.bird.getBoundingClientRect().left > lineX;
      prepare(g.id);
      scene.current.style.setProperty('--x', '0px');
      scene.current.style.setProperty('--y', '0px');
      flushSync(() => { setHeld(g.id); setCrossed(''); });
    }
    const area = scene.current.getBoundingClientRect();
    const box = g.bird.getBoundingClientRect();
    const left = between(area.left - box.width / 2, e.clientX - g.dx, area.right - box.width / 2);
    g.x += left - box.left;
    g.y += between(area.top, e.clientY - g.dy, area.bottom - box.height) - box.top;
    scene.current.style.setProperty('--x', `${g.x}px`);
    scene.current.style.setProperty('--y', `${g.y}px`);
    // All seven face left, so the beak crosses first. Pulling back a little way arms the line again.
    if (g.ready && left <= lineX) {
      g.ready = false;
      setCrossed(g.id);
      start(g.id);
    } else if (left > lineX + 24) g.ready = true;
  };

  const letGo = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g || g.pointer !== e.pointerId) return;
    if (e.type === 'pointerup') drag(e);
    grip.current = null;
    setHeld('');
    // The click that ends a drag comes right after this, so wait for it before accepting presses again.
    setTimeout(() => { dragged.current = false; });
    if (!g.moved || e.type !== 'pointerup') return;
    if (g.ready) setCrossed('');
    // Browsers refuse sound during a first touch drag and allow it as the finger lifts, so ask again here.
    if (active === g.id && status !== 'playing') start(g.id);
  };

  return (
    <section className="scene" ref={scene} aria-label="Birds to play">
      <Pixels className="ridge" rows={RIDGE} colors={{ m: '#93bfcb', s: '#e9f4f6' }} />
      <div className="wrap intro">
        <h1>Drag a bird past the post to hear it</h1>
        <p>Or press one.{rest > 0 && <> The other {rest} are below.</>}</p>
      </div>
      <div className="grass" aria-hidden="true" />
      <div className="fence" aria-hidden="true" />
      <div className="finish" ref={post} aria-hidden="true">
        <div className="post"><Pixels rows={POST} colors={INK} /></div>
        <Pixels className="paint" rows={PAINT} colors={{ w: '#ffffff', k: '#5f8c35' }} />
        <span className="sign"><Pixels rows={SIGN} colors={INK} /></span>
      </div>
      <div className="sheep" aria-hidden="true"><Pixels rows={flag ? SHEEP.flag[flag - 1] : held || active ? SHEEP.look : SHEEP.graze} colors={SHEEP.colors} /></div>
      {LINEUP.map(id => {
        const bird = birds.find(b => b.eBird === id);
        const mine = active === id ? status : 'idle';
        const on = mine === 'playing' || mine === 'loading';
        return (
          <button key={id} type="button" className="perch at" style={place(id)} data-spot={spot(id)} data-on={active === id} data-status={mine}
            onPointerDown={grab(id)} onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo}
            onClick={() => { if (!dragged.current) toggle(id); }} aria-label={`${on ? 'Stop' : 'Play'} ${bird ? birdName(bird) : id}`}>
            <Singer id={id} on={mine === 'playing'} />
            <span className="tag">{mine === 'playing' ? clock(seconds) : SHORT[id] ?? (bird ? birdName(bird) : ' ')}</span>
          </button>
        );
      })}
      {active && speaker && (
        <div className="say at" style={place(active)} data-spot={spot(active)} role="status">
          <p>
            {status === 'error' ? 'That clip did not load. Press again to retry.'
              : status === 'blocked' ? (held ? 'Let go and I will sing.' : 'Press me and I will sing.')
                : <>I’m {speaker.naughty_description}. <Link to={`/bird/${active}`}>More about me</Link></>}
          </p>
        </div>
      )}
    </section>
  );
};

export default Scene;
