import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import newSpecies from 'data/newSpecies.json';
import { birdApi } from 'services/api';
import { Bird } from 'types/bird';

// brnsku3 is a second copy of the skylark (skylar) with no recordings of its own.
const REPEATS = new Set(['brnsku3']);

/** The birds in the API, which are the ones Match and the description search know. */
export const useApiBirds = () =>
  useQuery({
    queryKey: ['birds'],
    queryFn: async () => {
      const { data } = await birdApi.list({ quantity: -1 });
      return (Array.isArray(data) ? data : data.results).filter(b => !REPEATS.has(b.eBird));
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
