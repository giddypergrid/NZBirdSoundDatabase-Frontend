import React, { useCallback, useEffect, useState } from 'react';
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

  return { ...search, q, mode, go };
};

/** Mode buttons on the left, field on the right. Names filter while typing, descriptions wait for Search. */
const SearchRow: React.FC<{ search: ReturnType<typeof useUrlSearch> }> = ({ search }) => {
  const { q, mode, go } = search;
  const [text, setText] = useState(q);
  useEffect(() => { setText(q); }, [q, mode]);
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
      <input type="search" value={text} onChange={e => change(e.target.value)} autoComplete="off"
        aria-label={mode === 'name' ? 'Bird name' : 'Describe the bird'}
        placeholder={mode === 'name' ? 'kea, plover, kiwi' : 'small green bird with a white eye ring'} />
      <button type="submit" className="search-go">Search</button>
      {(search.validationError || search.searchError) && <p className="search-error" role="alert">{search.validationError || search.searchError}</p>}
    </form>
  );
};
export default SearchRow;
