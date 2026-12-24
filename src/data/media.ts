import { useQuery } from '@tanstack/react-query';
import counts from './media.json';

// Photos and clips are static files in public/birds/<code>. media.json holds how many each bird has.

export type Credit = { by: string; lic: string; licUrl?: string; src: string };
export type PhotoInfo = Credit & { w: number; h: number };
export type ClipInfo = Credit & { label: string; secs: number };
export type BirdMedia = { photos: PhotoInfo[]; clips: ClipInfo[] };

const COUNTS = counts as unknown as Record<string, [number, number]>;
const base = (eBird: string) => `${process.env.PUBLIC_URL}/birds/${encodeURIComponent(eBird)}`;

export const photoCount = (eBird: string) => COUNTS[eBird]?.[0] ?? 0;
export const clipCount = (eBird: string) => COUNTS[eBird]?.[1] ?? 0;
export const photoUrl = (eBird: string, index = 0) => `${base(eBird)}/${index}.jpg`;
export const thumbUrl = (eBird: string, index = 0) => `${base(eBird)}/t${index}.jpg`;
export const clipUrl = (eBird: string, index = 0) => `${base(eBird)}/${index}.mp3`;

export const useBirdMedia = (eBird: string) =>
  useQuery({
    queryKey: ['media', eBird],
    queryFn: async (): Promise<BirdMedia> => {
      const r = await fetch(`${base(eBird)}/info.json`);
      if (!r.ok) throw new Error(`media ${r.status}`);
      return r.json();
    },
    enabled: !!COUNTS[eBird],
    staleTime: Infinity,
  });
