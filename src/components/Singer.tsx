import React from 'react';
import { SPRITES } from 'data/sprites';
import Pixels, { useBeat } from './Pixels';

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

/** A pixel bird that takes the space of its resting drawing. The other drawings may reach past that space. */
const Singer: React.FC<{ id: string; on: boolean; moving?: boolean }> = ({ id, on, moving = false }) => {
  const { rows, colors, sing, pad, beat, ms, move, walks } = SPRITES[id];
  const pose = useBeat(on && !moving, beat, ms);
  const step = useBeat(moving, [1, 2], walks ? 110 : 90);
  const drawing = step ? move[step - 1] : pose ? sing[pose - 1] : rows;
  const left = step ? Math.round((drawing[0].length - rows[0].length) / 2) : pose ? pad : 0;
  return (
    <span className="bird" style={{ '--w': rows[0].length, '--h': rows.length, '--pad': left } as Vars}>
      <Pixels rows={drawing} colors={colors} />
    </span>
  );
};
export default Singer;
