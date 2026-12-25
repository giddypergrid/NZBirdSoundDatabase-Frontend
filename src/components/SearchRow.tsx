import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchMode, useBirdSearch } from 'helpers/useBirdSearch';
import { Bird } from 'types/bird';

/** Search that lives in the address bar, so Back, reload and a shared link all keep it. */
export const useUrlSearch = (allBirds: Bird[]) => {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const mode: SearchMode = params.get('by') === 'description' ? 'description' : 'name';
  const search = useBirdSearch(allBirds);
  const { handleSearch } = search;

  useEffect(() => { handleSearch(q, mode); }, [q, mode, handleSearch]);

  const go = useCallback((nextQ: string, nextMode: SearchMode, replace = false) => {
    const next: Record<string, string> = {};
    if (nextQ) next.q = nextQ;
    if (nextMode === 'description') next.by = nextMode;
    setParams(next, { replace, preventScrollReset: true });
  }, [setParams]);

  // The address changes a moment before the search starts, and the old list must not show in between.
  const isSearching = search.isSearching || (mode === 'description' && q.trim() !== search.searchQuery);
  return { ...search, isSearching, q, mode, go };
};

/** Mode buttons on the left, field on the right. Names filter while typing, descriptions wait for Search. */
const SearchRow: React.FC<{ search: ReturnType<typeof useUrlSearch> }> = ({ search }) => {
  const { q, mode, go } = search;
  const [text, setText] = useState(q);
  useEffect(() => { setText(q); }, [q, mode]);
  // The description field grows with its text, up to the height set in the styles.
  const area = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (!area.current) return;
    area.current.style.height = 'auto';
    area.current.style.height = `${area.current.scrollHeight + 4}px`;
  }, [text, mode]);
  const change = (value: string) => {
    setText(value);
    if (mode === 'name') go(value, 'name', true);
  };
  return (
    <form className="search" role="search" onSubmit={e => { e.preventDefault(); go(text.trim(), mode); }}>
      <div className="search-modes" role="group" aria-label="Search by">
        <button type="button" aria-pressed={mode === 'name'} onClick={() => go('', 'name')}>By name</button>
        <button type="button" aria-pressed={mode === 'description'} onClick={() => go('', 'description')}>By description</button>
      </div>
      {mode === 'name'
        ? <input type="search" value={text} onChange={e => change(e.target.value)} autoComplete="off" aria-label="Bird name" placeholder="kea, plover, kiwi" />
        : <textarea ref={area} rows={2} value={text} onChange={e => change(e.target.value)} enterKeyHint="search" aria-label="Describe the bird" placeholder="small green bird with a white eye ring"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go(text.trim(), mode); } }} />}
      <button type="submit" className="search-go">Search</button>
      {search.searchError && <p className="search-error" role="alert">{search.searchError}</p>}
    </form>
  );
};
export default SearchRow;
