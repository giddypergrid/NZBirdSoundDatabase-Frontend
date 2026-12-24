import React, { useEffect, useRef, useState } from 'react';
import Pixels, { stillness, useBeat } from './Pixels';

// A sheep that strolls behind the fence, stops to graze, and looks up while a bird sings.
// To take it out, delete this file, its line in Scene.tsx and the .sheep rules in site.css.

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

const Sheep: React.FC<{ listening: boolean }> = ({ listening }) => {
  const box = useRef<HTMLDivElement>(null);
  // `at` is how far across it is, from 0 to 1.
  const [trip, setTrip] = useState({ at: 0.06, back: false, ms: 0 });
  const [walking, setWalking] = useState(false);
  const step = useBeat(walking, [0, 1, 2, 3], STEP);
  const waits = listening && !walking;

  useEffect(() => {
    if (waits || stillness()) return;
    const timer = setTimeout(() => {
      if (walking) return setWalking(false);
      const width = box.current!.offsetWidth;
      const room = box.current!.parentElement!.clientWidth - width;
      const far = width * (1.5 + Math.random() * 2);
      const back = trip.at * room + far > room || (trip.at * room > far && Math.random() < 0.4);
      const at = Math.max(0, Math.min(1, trip.at + (back ? -far : far) / room));
      setTrip({ at, back, ms: (Math.abs(at - trip.at) * room * STEP * 20) / width });
      setWalking(true);
    }, walking ? trip.ms : trip.ms ? 2000 + Math.random() * 2500 : 900);
    return () => clearTimeout(timer);
  }, [walking, waits, trip]);

  return (
    <div className="sheep" ref={box} data-back={trip.back} aria-hidden="true" style={{ '--at': trip.at, transitionDuration: `${trip.ms}ms` } as React.CSSProperties}>
      <Pixels rows={walking ? WALK[step] : listening ? LOOK : GRAZE} colors={COLORS} />
    </div>
  );
};
export default Sheep;
