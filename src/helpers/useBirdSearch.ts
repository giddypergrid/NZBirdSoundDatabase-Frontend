import { useCallback, useMemo, useRef, useState } from 'react';
import { countWords, loadDescribeSearch } from 'helpers/describeSearch';
import { Bird } from 'types/bird';

/** Lower case without macrons, so tui finds tūī. */
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export type SearchMode = 'name' | 'description';

/** How many birds a description gives, and how many words it may have. */
const MATCHES = 6;
const MOST_WORDS = 300;

/**
 * Bird search by name (part of the name) or by description.
 *
 *  - `filteredBirds`: the birds to show, in the right order.
 *  - `handleSearch(query, mode)`: run a search. Mode defaults to 'name'.
 *  - `isSearching`: true while a description search is running.
 *  - `searchError`: what to tell the visitor when a search did not run.
 */
export const useBirdSearch = (allBirds: Bird[]) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMode, setActiveMode] = useState<SearchMode>('name');
  const [found, setFound] = useState<string[] | null>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Prevent out-of-order answers from replacing a newer query.
  const latestRequestId = useRef(0);

  const filteredBirds: Bird[] = useMemo(() => {
    if (!searchQuery) return allBirds;

    if (activeMode === 'name') {
      const q = plain(searchQuery);
      return allBirds.filter(b => plain(`${b.common_name} ${b.scientific_name} ${b.extra_name ?? ''}`).includes(q));
    }
    const eBirdToBird = new Map(allBirds.map(b => [b.eBird, b]));
    // Without the word file, the texts that came with the birds are searched instead.
    const codes = found ?? countWords(searchQuery, allBirds.map(b => ({ eBird: b.eBird, text: `${b.common_name} ${b.extra_name ?? ''} ${b.description ?? ''} ${b.sound_description ?? ''}` })));
    return codes.map(eBird => eBirdToBird.get(eBird)).filter(Boolean).slice(0, MATCHES) as Bird[];
  }, [searchQuery, activeMode, found, allBirds]);

  const handleSearch = useCallback(async (query: string, mode: SearchMode = 'name') => {
    const requestId = ++latestRequestId.current;
    const trimmed = query.trim();
    setSearchQuery(trimmed);
    setActiveMode(mode);
    setSearchError(null);
    setFound([]);
    setIsSearching(false);

    if (mode === 'name') return;
    if (!trimmed) { loadDescribeSearch().catch(() => {}); return; }   // fetches the file while the visitor types

    const wordCount = trimmed.split(/\s+/).length;
    if (wordCount > MOST_WORDS) {
      setSearchError(`That is ${wordCount} words. Please keep it under ${MOST_WORDS}.`);
      return;
    }

    setIsSearching(true);
    try {
      const rank = await loadDescribeSearch();
      await new Promise(done => { setTimeout(done, 30); });   // lets a slow phone draw "Searching" first
      if (requestId === latestRequestId.current) setFound(rank(trimmed));
    } catch {
      if (requestId === latestRequestId.current) setFound(null);
    } finally {
      if (requestId === latestRequestId.current) setIsSearching(false);
    }
  }, []);

  return { filteredBirds, handleSearch, isSearching, searchError, searchQuery };
};
