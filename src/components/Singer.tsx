import React from 'react';
import { SPRITES } from 'data/sprites';
import Pixels, { useBeat } from './Pixels';

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

/** A pixel bird that takes the space of its resting drawing. The singing drawings may reach past that space. */
const Singer: React.FC<{ id: string; on: boolean }> = ({ id, on }) => {
  const { rows, colors, sing, pad = 0, beat = [0], ms = 200 } = SPRITES[id];
  const pose = useBeat(on, beat, ms);
  return (
    <span className="bird" data-hop={on && !sing} style={{ '--w': rows[0].length, '--h': rows.length, '--pad': pose ? pad : 0 } as Vars}>
      <Pixels rows={sing && pose ? sing[pose - 1] : rows} colors={colors} />
    </span>
  );
};
export default Singer;
