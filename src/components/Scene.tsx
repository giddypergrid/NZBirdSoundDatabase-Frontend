import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SPRITES } from 'data/sprites';
import { birdName, clock } from 'helpers/birds';
import { Bird } from 'types/bird';
import NoticeBoard from './NoticeBoard';
import Pixels, { stillness } from './Pixels';
import { Status, usePlayer } from './Player';
import Sheep from './Sheep';
import Singer from './Singer';

// Pixel birds on a farm fence, in the manner of early 2000s pixel art pages.
// Press one and it drops to the grass to sing, while the next bird waiting takes its place on the wire.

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

// The names on the tags. The first seven start on the wire, left to right, and the others wait their turn in this order.
const NAMES: Record<string, string> = {
  tui1: 'Tui', kea1: 'Kea', nezfan1: 'Fantail', morepo2: 'Morepork', nibkiw1: 'Kiwi', litpen1: 'Penguin', purswa6: 'Pukeko',
  sackin1: 'Kingfisher', nezpig2: 'Kereru', nezbel1: 'Bellbird', ausmag2: 'Magpie', silver3: 'Silvereye', kokako3: 'Kokako', parshe1: 'Shelduck', saddle2: 'Saddleback',
};
const PLACES = 7;

// Phones put the first four places on the top wire and the rest on the one below.
const TOP = 4;
const place = (slot: number): Vars => {
  const row = slot < TOP ? 0 : 1;
  const col = row ? (slot - TOP) / (PLACES - TOP - 1) : slot / (TOP - 1);
  const i = slot / (PLACES - 1);
  // The bubble goes on the roomier side of the singer, so --right is 1 in the right half of the scene.
  return { '--i': i, '--right': i < 0.5 ? 0 : 1, '--row': row, '--col': col, '--col-right': col < 0.5 ? 0 : 1 };
};

// One bird's stay in the scene. `key` counts the arrivals, so a bird that comes back later is a new visit.
type Visit = { key: number; id: string; slot: number };
type Cast = { wire: Visit[]; down?: Visit; off: Visit[]; waiting: string[]; next: number };

const opening = (ids: string[]): Cast => ({ wire: ids.slice(0, PLACES).map((id, slot) => ({ key: slot, id, slot })), off: [], waiting: ids.slice(PLACES), next: PLACES });

/** The cast after the player moves on to `on`, which is '' when no bird in the scene has the player. */
const follow = (cast: Cast, on: string): Cast => {
  if ((cast.down?.id ?? '') === on) return cast;
  const off = cast.down ? [...cast.off, cast.down] : cast.off;
  const down = cast.wire.find(v => v.id === on);
  if (!down) return cast.down ? { ...cast, down: undefined, off } : cast;
  // After a long run of quick presses all the others may still be on their way out. Then the first of those turns round.
  const waiting = cast.waiting.length ? cast.waiting : [off[0].id];
  const newcomer = { key: cast.next, id: waiting[0], slot: down.slot };
  return {
    wire: cast.wire.map(v => (v === down ? newcomer : v)), down, next: cast.next + 1,
    off: off.filter(v => v.id !== newcomer.id), waiting: waiting.slice(1),
  };
};

// The birds as they were left, so that Back from a bird's page finds the same ones.
let kept = opening(Object.keys(NAMES));

type Spot = 'wire' | 'down' | 'off';
const time = (spot: Spot, slot: number, walks?: boolean) =>
  spot === 'down' ? 480 : spot === 'off' ? (walks ? 700 + slot * 170 : 1100) : walks ? 1500 - slot * 80 : 1150 - slot * 60;

type PerchProps = { visit: Visit; spot: Spot; bird?: Bird; status: Status; seconds: number; press: (id: string) => void; left: (visit: Visit) => void };

const Perch: React.FC<PerchProps> = ({ visit, spot, bird, status, seconds, press, left }) => {
  const { key, id, slot } = visit;
  const box = useRef<HTMLDivElement>(null);
  const [settled, setSettled] = useState(key < PLACES ? spot : '');
  const moving = settled !== spot && !stillness();
  const { walks } = SPRITES[id];
  const ms = time(spot, slot, walks);
  const on = status === 'playing' || status === 'loading';

  useEffect(() => {
    if (settled === spot && spot !== 'off') return;
    const timer = setTimeout(() => (spot === 'off' ? left(visit) : setSettled(spot)), stillness() ? 0 : ms);
    return () => clearTimeout(timer);
  }, [settled, spot, ms, left, visit]);

  // A bird that leaves hands the keyboard to the one that took its place.
  useLayoutEffect(() => {
    if (spot === 'off' && box.current?.contains(document.activeElement)) {
      document.querySelector<HTMLElement>(`.visit[data-spot='wire'][data-slot='${slot}'] .perch`)?.focus({ preventScroll: true });
    }
  }, [spot, slot]);

  return (
    <div className="visit" ref={box} style={{ ...place(slot), '--ms': `${ms}ms` } as Vars} data-bird={id} data-slot={slot} data-spot={spot} data-moving={moving} data-walks={!!walks} aria-hidden={spot === 'off'}>
      <button type="button" className="perch" data-status={status} tabIndex={spot === 'off' ? -1 : undefined} onClick={() => press(id)}
        onKeyDown={e => { if (e.repeat && e.key === 'Enter') e.preventDefault(); }} aria-label={`${on ? 'Stop' : 'Play'} ${bird ? birdName(bird) : NAMES[id]}`}>
        <Singer id={id} on={status === 'playing'} moving={moving} />
        <span className="tag">{status === 'playing' ? clock(seconds) : NAMES[id]}</span>
      </button>
      {spot === 'down' && <i className="sheep-spot" />}
      {spot !== 'wire' && bird && (
        <div className="say" role="status">
          <p>
            {status === 'error' ? 'That clip did not load. Press again to retry.'
              : status === 'blocked' ? 'Press me and I will sing.'
                : <>I’m {bird.naughty_description}. <Link to={`/bird/${id}`}>More about me</Link></>}
          </p>
        </div>
      )}
    </div>
  );
};

const Scene: React.FC<{ birds: Bird[] }> = ({ birds }) => {
  const { eBird, clip, status, seconds, toggle } = usePlayer();
  const [cast, setCast] = useState(kept);
  // The player decides who is singing, so a press here, a press on a card below and the end of a song all come through here.
  const now = follow(cast, status !== 'idle' && clip === 0 ? eBird : '');
  if (now !== cast) setCast(now);

  useEffect(() => {
    kept = { ...opening([...cast.wire.map(v => v.id), ...cast.waiting, ...cast.off.map(v => v.id)]), down: cast.down && { ...cast.down, key: -1 } };
  }, [cast]);

  const left = useCallback((visit: Visit) => setCast(c => (c.off.includes(visit) ? { ...c, off: c.off.filter(v => v !== visit), waiting: [...c.waiting, visit.id] } : c)), []);

  // The newest visit to a place comes first, which lets React add and remove birds without moving the one that has the keyboard.
  const visits = now.wire.flatMap((v): [Visit, Spot][] => [
    [v, 'wire'],
    ...(now.down?.slot === v.slot ? [[now.down, 'down'] as [Visit, Spot]] : []),
    ...now.off.filter(o => o.slot === v.slot).reverse().map((o): [Visit, Spot] => [o, 'off']),
  ]);

  return (
    <div className="field">
      <section className="scene" aria-label="Birds to play">
        <Pixels className="ridge" rows={RIDGE} colors={{ m: '#93bfcb', s: '#e9f4f6' }} />
        <div className="wrap intro">
          <h1>Press a bird to hear it</h1>
          <p>Another takes its place.{birds.length > 0 && <> All {birds.length} are below.</>}</p>
        </div>
        <div className="grass" aria-hidden="true" />
        <Sheep singer={now.down} />
        <div className="fence" aria-hidden="true" />
        {visits.map(([visit, spot]) => (
          <Perch key={visit.key} visit={visit} spot={spot} bird={birds.find(b => b.eBird === visit.id)}
            status={spot === 'down' ? status : 'idle'} seconds={seconds} press={toggle} left={left} />
        ))}
      </section>
      <NoticeBoard />
    </div>
  );
};

export default Scene;
