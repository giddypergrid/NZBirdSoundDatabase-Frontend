import React, { useEffect } from 'react';
import { Link, useNavigationType } from 'react-router-dom';
import Pixels, { letters } from './Pixels';

const WORDMARK = letters('NZ BIRD SOUNDS');
const INK = { '1': '#1d2b36' };

/** Page title, and the top of the page on a fresh visit. Back keeps its place. */
export const usePage = (title: string) => {
  const how = useNavigationType();
  useEffect(() => { document.title = title; }, [title]);
  useEffect(() => { if (how !== 'POP') window.scrollTo(0, 0); }, [title, how]);
};

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="nzb">
    <header>
      <div className="wrap head">
        <Link className="site" to="/" aria-label="NZ Bird Sounds, home"><Pixels rows={WORDMARK} colors={INK} /></Link>
        <nav aria-label="Main">
          <Link to="/">Birds</Link>
          <Link to="/match">Match a sound</Link>
          <Link to="/legal#data">Credits</Link>
        </nav>
      </div>
    </header>
    <main>{children}</main>
    <footer className="wrap">
      <p>
        <Link to="/legal#data">Credits and licences</Link> <Link to="/legal#privacy">Privacy</Link> <Link to="/legal#terms">Terms</Link>{' '}
        <Link to="/legal#contact">Contact</Link> <a href="https://github.com/giddypergrid/NZBirdSoundDatabase-Frontend">Source on GitHub</a>
      </p>
      <p>&copy; {new Date().getFullYear()} New Zealand Bird Sound Database. No cookies, no tracking, no ads.</p>
    </footer>
  </div>
);
export default Shell;
