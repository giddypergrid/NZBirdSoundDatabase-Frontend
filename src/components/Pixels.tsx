import React, { useEffect, useState } from 'react';

/** Draws rows of characters as squares. '.' is empty, and --px sets the size of one square. */
const Pixels = React.memo<{ rows: string[]; colors: Record<string, string>; className?: string }>(({ rows, colors, className }) => (
  <svg className={className} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true"
    style={{ width: `calc(var(--px) * ${rows[0].length})`, height: `calc(var(--px) * ${rows.length})` }}>
    {rows.map((row, y) => {
      const runs: React.ReactNode[] = [];
      for (let x = 0; x < row.length;) {
        let end = x + 1;
        while (end < row.length && row[end] === row[x]) end++;
        if (row[x] !== '.') runs.push(<rect key={x} x={x} y={y} width={end - x} height={1} fill={colors[row[x]]} />);
        x = end;
      }
      return <g key={y}>{runs}</g>;
    })}
  </svg>
));
export default Pixels;

/** True when the visitor has asked for less motion. */
export const stillness = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Steps through `beat` while `on`. With reduced motion it holds the first drawing instead. */
export const useBeat = (on: boolean, beat: number[], ms: number) => {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!on || stillness()) return;
    const timer = setInterval(() => setStep(n => n + 1), ms);
    return () => { clearInterval(timer); setStep(0); };
  }, [on, ms]);
  return on ? beat[step % beat.length] : 0;
};

// 5 by 5 letters.
const FONT: Record<string, string> = {
  N: '1...1 11..1 1.1.1 1..11 1...1', Z: '11111 ...1. ..1.. .1... 11111', B: '1111. 1...1 1111. 1...1 1111.', I: '111 .1. .1. .1. 111',
  R: '1111. 1...1 1111. 1..1. 1...1', D: '1111. 1...1 1...1 1...1 1111.', S: '.1111 1.... .111. ....1 1111.', O: '.111. 1...1 1...1 1...1 .111.',
  U: '1...1 1...1 1...1 1...1 .111.', ' ': '... ... ... ... ...',
};
export const letters = (text: string) => [0, 1, 2, 3, 4].map(r => text.split('').map(c => FONT[c].split(' ')[r]).join('.'));
