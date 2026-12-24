import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { clipCount, photoCount } from 'data/media';
import newSpecies from 'data/newSpecies.json';
import { birdApi } from 'services/api';
import { Bird } from 'types/bird';

// Leaves out birds with no photo and no clip. Those are an extinct bittern (nezbit1), an invented bird (spybird) and a second skylark (brnsku3).
const hasMedia = (b: Bird) => photoCount(b.eBird) > 0 || clipCount(b.eBird) > 0;

/** The birds in the API, which are the ones Match and the description search know. */
export const useApiBirds = () =>
  useQuery({
    queryKey: ['birds'],
    queryFn: async () => {
      const { data } = await birdApi.list({ quantity: -1 });
      return (Array.isArray(data) ? data : data.results).filter(hasMedia);
    },
    staleTime: 5 * 60 * 1000,
  });

/** All birds on the site, with the species that live in the front end added. */
export const useBirds = () => {
  const { data, isLoading, isError } = useApiBirds();
  const birds = useMemo(() => {
    if (!data) return [];
    const known = new Set(data.map(b => b.eBird));
    return [...data, ...(newSpecies as Bird[]).filter(b => !known.has(b.eBird))];
  }, [data]);
  return { birds, isLoading, isError };
};
