import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { clipCount, photoCount } from 'data/media';
import corrections from 'data/corrections.json';
import newSpecies from 'data/newSpecies.json';
import { birdApi } from 'services/api';
import { Bird } from 'types/bird';

// Leaves out birds with no photo and no clip. Those are an extinct bittern (nezbit1), an invented bird (spybird), a second skylark (brnsku3)
// and two birds that do not live here, the American black oystercatcher (blkoys) and the spotted crake (spocra1).
const hasMedia = (b: Bird) => photoCount(b.eBird) > 0 || clipCount(b.eBird) > 0;

/** Checked texts and names from data/corrections.json take the place of the ones in the API. */
const corrected = (b: Bird): Bird => ({ ...b, ...(corrections as Record<string, Partial<Bird>>)[b.eBird] });

/** All birds on the site, those in the API and the species that live in the front end. */
export const useBirds = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['birds'],
    queryFn: async () => (await birdApi.list({ quantity: -1 })).data,
    staleTime: 5 * 60 * 1000,
  });
  const birds = useMemo(() => {
    if (!data) return [];
    const list = Array.isArray(data) ? data : data.results, known = new Set(list.map(b => b.eBird));
    return [...list, ...(newSpecies as Bird[]).filter(b => !known.has(b.eBird))].filter(hasMedia).map(corrected);
  }, [data]);
  return { birds, isLoading, isError };
};
