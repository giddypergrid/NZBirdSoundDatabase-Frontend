import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Photo from 'components/Photo';
import { PlayButton } from 'components/Player';
import Scene from 'components/Scene';
import SearchRow, { useUrlSearch } from 'components/SearchRow';
import Shell, { usePage } from 'components/Shell';
import { birdName, byName } from 'helpers/birds';
import { useBirds } from 'hooks/useBirds';

const FIRST = 30;
const short = (text: string) => (text.length > 80 ? `${text.slice(0, 80).trim()}…` : text);

const HomePage: React.FC = () => {
  usePage('NZ Bird Sound Database');
  const { birds, isLoading, isError } = useBirds();
  const [params, setParams] = useSearchParams();
  const search = useUrlSearch(birds);
  const list = search.mode === 'description' && search.q ? search.filteredBirds : byName(search.filteredBirds);
  const shown = params.get('show') === 'all' ? list.length : FIRST;
  const more = () => { const p = new URLSearchParams(params); p.set('show', 'all'); setParams(p, { replace: true, preventScrollReset: true }); };

  return (
    <Shell>
      <Scene birds={birds} />
      <div className="wrap">
        <SearchRow search={search} />
        <h2 aria-live="polite">
          {isLoading ? 'Loading the birds' : isError ? 'The birds did not load. Reload to try again.' : search.isSearching ? 'Searching'
            : search.q ? <>{list.length} {list.length === 1 ? 'match' : 'matches'} for “{short(search.q)}” <button type="button" className="linkish" onClick={() => search.go('', 'name')}>Show all {birds.length}</button></>
              : `All ${birds.length} birds, more or less`}
        </h2>
        {!search.q && !isLoading && !isError && <p>One of them is a wētā. It is in the recordings, so it is in the list.</p>}
        <ul className="cards">
          {!search.isSearching && list.slice(0, shown).map(b => (
            <li key={b.eBird}>
              <Photo bird={b} width={104} height={104} alt="" />
              <div>
                <h3><Link to={`/bird/${b.eBird}`}>{birdName(b)}</Link></h3>
                <p>{b.naughty_description}</p>
                <PlayButton eBird={b.eBird} name={birdName(b)} />
              </div>
            </li>
          ))}
        </ul>
        {list.length > shown && !search.isSearching && <p><button type="button" className="more" onClick={more}>Show the other {list.length - shown}</button></p>}
      </div>
    </Shell>
  );
};
export default HomePage;
