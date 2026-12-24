import { useQuery } from '@tanstack/react-query';
import counts from './media.json';

// Photos and clips are static files in public/birds/<code>. media.json holds how many each bird has,
// then where the bird sits in its first photo.

export type Credit = { by: string; lic: string; licUrl?: string; src: string };
/** `focus` is the bird's place in the photo, as fractions of the width and height. */
export type PhotoInfo = Credit & { w: number; h: number; focus: number[] };
export type ClipInfo = Credit & { label: string; secs: number };
export type BirdMedia = { photos: PhotoInfo[]; clips: ClipInfo[] };

const COUNTS = counts as unknown as Record<string, number[]>;
const base = (eBird: string) => `${process.env.PUBLIC_URL}/birds/${encodeURIComponent(eBird)}`;

// Browsers keep these files for a day. Raise this when photos or clips are renumbered, so old ones are not shown with new credits.
const MEDIA_SET = '?v=2';

export const photoCount = (eBird: string) => COUNTS[eBird]?.[0] ?? 0;
export const clipCount = (eBird: string) => COUNTS[eBird]?.[1] ?? 0;
export const firstFocus = (eBird: string) => COUNTS[eBird]?.slice(2) ?? [];
export const photoUrl = (eBird: string, index = 0) => `${base(eBird)}/${index}.jpg${MEDIA_SET}`;
export const thumbUrl = (eBird: string, index = 0) => `${base(eBird)}/t${index}.jpg${MEDIA_SET}`;
export const clipUrl = (eBird: string, index = 0) => `${base(eBird)}/${index}.mp3${MEDIA_SET}`;

export const useBirdMedia = (eBird: string) =>
  useQuery({
    queryKey: ['media', eBird],
    queryFn: async (): Promise<BirdMedia> => {
      const r = await fetch(`${base(eBird)}/info.json${MEDIA_SET}`);
      if (!r.ok) throw new Error(`media ${r.status}`);
      return r.json();
    },
    enabled: !!COUNTS[eBird],
    staleTime: Infinity,
  });
