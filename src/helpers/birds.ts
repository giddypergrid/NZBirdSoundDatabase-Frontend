import { Bird } from 'types/bird';

export const birdName = (b: Bird) => b.common_name.trim();
export const byName = (birds: Bird[]) => [...birds].sort((a, b) => birdName(a).localeCompare(birdName(b)));
export const clock = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
