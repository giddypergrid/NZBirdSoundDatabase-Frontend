import React, { useEffect, useRef, useState } from 'react';
import Pixels, { stillness, useBeat } from './Pixels';

// A sheep that strolls behind the fence, stops to graze and sometimes sleeps. When a bird sings it wakes up, hops over and looks up at it.
// To take it out, delete this file, its lines in Scene.tsx and the .sheep rules in site.css.

const COLORS = { k: '#1d2b36', w: '#fbf8ee', s: '#dcd5c3', f: '#4a4341', d: '#2f2a29' };
const GRAZE = [
  '....kkk.kkkk.kkk..........',
  '...kwwwkwwwwkwwwk.........',
  '..kwwwwwwwwwwwwwwkk.......',
  '.kwwswwwwswwwwswwwwk......',
  '.kwwwwswwwwswwwwwwwwk.....',
  'kswwwwwwwwwwwwswwwwkkk....',
  'kwwswwwwswwwwwwwswkffffkk.',
  '.kwwwwwwwwwwswwwwwkfffffk.',
  '.kswwwswwwwwwwwwwk.kfwfffk',
  '..kwwwwwwwswwwswk..kfffffk',
  '...kkwwwwwwwwwkk....kffffk',
  '....kffkkkkkffk......kffk.',
  '....kff.....ff........kk..',
  '....kff.....ff............',
  '....kkk.....kk............',
];
// GRAZE with its eye closed and its legs folded.
const SLEEP = [
  ...GRAZE.slice(0, 8),
  '.kswwwswwwwwwwwwwk.kfssffk',
  ...GRAZE.slice(9, 11),
  '...kffffkkkkffffk....kffk.',
  '....kkkkk..kkkkk......kk..',
];
const Z = ['kkkk', '..k.', '.k..', 'kkkk'];
const LOOK = [
  '..................kkkk....',
  '.................kwwwwk...',
  '...............kkkffffkkk.',
  '..............kffkffffkffk',
  '....kkk.kkkk.kkkkfwffwfkk.',
  '...kwwwkwwwwkwwwkffffffk..',
  '..kwwwwwwwwwwwwwkffffffk..',
  '.kwwswwwwswwwwswwkffffk...',
  '.kwwwwswwwwswwwwwkffffk...',
  'kswwwwwwwwwwwwswwwkkkk....',
  'kwwswwwwswwwwwwwswwwk.....',
  '.kwwwwwwwwwwswwwwwwwk.....',
  '.kswwwswwwwwwwwwwswwk.....',
  '..kwwwwwwwswwwswwwwk......',
  '...kkwwwwwwwwwwwwkk.......',
  '....kffkkkkkkffkk.........',
  '....kff......ff...........',
  '....kff......ff...........',
  '....kkk......kk...........',
];
const WALK = [
  [
    '....kkk.kkkk.kkk.kk.......',
    '...kwwwkwwwwkwwwkffkkk....',
    '..kwwwwwwwwwwwwwwkkfffkk..',
    '.kwwswwwwswwwwswwwkfwfffk.',
    '.kwwwwswwwwswwwwwwkffffffk',
    'kswwwwwwwwwwwwswwwkkfffffk',
    'kwwswwwwswwwwwwwswwkkkkkk.',
    '.kwwwwwwwwwwswwwwwwk......',
    '.kswwwswwwwwwwwwwswk......',
    '..kwwwwwwwswwwswwwk.......',
    '...kkwwwwwwwwwwwkk........',
    '....kffkkkkkkffk..........',
    '....ddff....ffdd..........',
    '...dd..ff..ff..dd.........',
    '...kk..kk..kk..kk.........',
  ],
  [
    '....kkk.kkkk.kkk.kk.......',
    '...kwwwkwwwwkwwwkffkkk....',
    '..kwwwwwwwwwwwwwwkkfffkk..',
    '.kwwswwwwswwwwswwwkfwfffk.',
    '.kwwwwswwwwswwwwwwkffffffk',
    'kswwwwwwwwwwwwswwwkkfffffk',
    'kwwswwwwswwwwwwwswwkkkkkk.',
    '.kwwwwwwwwwwswwwwwwk......',
    '.kswwwswwwwwwwwwwswk......',
    '..kwwwwwwwswwwswwwk.......',
    '...kkwwwwwwwwwwwkk........',
    '....kffkkkkkkffk..........',
    '.....ff......ffd..........',
    '.....ff......ffk..........',
    '.....kk......kk...........',
  ],
  [
    '....kkk.kkkk.kkk.kk.......',
    '...kwwwkwwwwkwwwkffkkk....',
    '..kwwwwwwwwwwwwwwkkfffkk..',
    '.kwwswwwwswwwwswwwkfwfffk.',
    '.kwwwwswwwwswwwwwwkffffffk',
    'kswwwwwwwwwwwwswwwkkfffffk',
    'kwwswwwwswwwwwwwswwkkkkkk.',
    '.kwwwwwwwwwwswwwwwwk......',
    '.kswwwswwwwwwwwwwswk......',
    '..kwwwwwwwswwwswwwk.......',
    '...kkwwwwwwwwwwwkk........',
    '....kffkkkkkkffk..........',
    '....ffdd....ddff..........',
    '...ff..dd..dd..ff.........',
    '...kk..kk..kk..kk.........',
  ],
  [
    '....kkk.kkkk.kkk.kk.......',
    '...kwwwkwwwwkwwwkffkkk....',
    '..kwwwwwwwwwwwwwwkkfffkk..',
    '.kwwswwwwswwwwswwwkfwfffk.',
    '.kwwwwswwwwswwwwwwkffffffk',
    'kswwwwwwwwwwwwswwwkkfffffk',
    'kwwswwwwswwwwwwwswwkkkkkk.',
    '.kwwwwwwwwwwswwwwwwk......',
    '.kswwwswwwwwwwwwwswk......',
    '..kwwwwwwwswwwswwwk.......',
    '...kkwwwwwwwwwwwkk........',
    '....kffkkkkkkffk..........',
    '.....ff......dff..........',
    '....kkd......dkk..........',
    '.....kk......kk...........',
  ],
];
const STEP = 150;

type Bird = { slot: number };
type Act = { mood: 'graze' | 'walk' | 'sleep' | 'start' | 'hop' | 'land' | 'listen' | 'linger'; at: number; back: boolean; ms: number; until: number; singer?: Bird };

const Sheep: React.FC<{ singer?: Bird }> = ({ singer }) => {
  const box = useRef<HTMLDivElement>(null);
  const strolls = useRef(0);
  // `at` is how far across it is, from 0 to 1, and `singer` the bird it knew of when it began this.
  const [act, setAct] = useState<Act>(() => ({ mood: 'graze', at: 0.06, back: false, ms: 900, until: Date.now() + 900 }));
  const { mood, at, back, ms } = act;
  const step = useBeat(mood === 'walk', [0, 1, 2, 3], STEP);

  useEffect(() => {
    const news = act.singer !== singer;
    if (stillness() && !news) return;
    const next = () => {
      const scene = box.current!.parentElement!;
      const width = box.current!.offsetWidth, room = scene.clientWidth - width;
      const x = mood === 'walk' ? box.current!.offsetLeft : at * room;
      const go = (mood: Act['mood'], ms: number, to = x, turn = to === x ? back : to < x) => setAct({ mood, at: to / room, back: turn, ms, until: Date.now() + ms, singer });

      if (singer) {
        strolls.current = 0;
        const spot = scene.querySelector<HTMLElement>('.sheep-spot')!;
        const left = spot.offsetLeft - spot.offsetWidth - width, right = spot.offsetLeft + spot.offsetWidth;
        if (stillness()) return go('listen', 0, x, spot.offsetLeft < x + width / 2);
        if (mood === 'sleep') return go('start', 420);
        if (mood === 'hop') return go('land', 80);
        // Right of these three birds and left of the others, no fence post hides its face. On phones there is room on one side only.
        const beyond = left < 0 || (right <= room && [0, 2, 5].includes(singer.slot));
        const far = (beyond ? right : left) - x;
        if (Math.abs(far) < width / 10) return go('listen', 1000, x, beyond);
        return go('hop', 260, x + far / Math.ceil(Math.abs(far) / Math.max(width, room / 8)));
      }
      if (stillness()) return go('graze', 0);
      if (act.singer) return go('linger', 1900);
      if (mood === 'walk') {
        if (++strolls.current < 3 || Math.random() > 0.5) return go('graze', 2000 + Math.random() * 2500);
        strolls.current = 0;
        return go('sleep', 12000 + Math.random() * 8000);
      }
      if (mood === 'sleep') return go('linger', 1900);
      // The notice board stands in the scene on wide screens only. On others it is below, and its left is 0.
      const end = (document.querySelector('.board')?.getBoundingClientRect().left || scene.clientWidth) - width;
      const far = width * (1.5 + Math.random() * 2);
      const to = Math.max(0, Math.min(end, x + (x + far > end || (x > far && Math.random() < 0.4) ? -far : far)));
      go('walk', (Math.abs(to - x) * STEP * 20) / width, to);
    };
    // News of a bird interrupts it, except in the middle of a hop.
    const timer = setTimeout(next, news && !['start', 'hop', 'land'].includes(mood) ? 0 : act.until - Date.now());
    return () => clearTimeout(timer);
  }, [act, singer, mood, at, back]);

  return (
    <div className="sheep" ref={box} data-mood={mood} data-back={back} aria-hidden="true" style={{ '--at': at, transitionDuration: `${ms}ms` } as React.CSSProperties}>
      <Pixels rows={mood === 'graze' ? GRAZE : mood === 'sleep' ? SLEEP : ['walk', 'hop', 'land'].includes(mood) ? WALK[step] : LOOK} colors={COLORS} />
      {mood === 'sleep' && <Pixels className="sheep-z" rows={Z} colors={COLORS} />}
    </div>
  );
};
export default Sheep;
