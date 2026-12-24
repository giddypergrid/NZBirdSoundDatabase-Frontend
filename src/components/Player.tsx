import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { clipCount, clipUrl } from 'data/media';
import { clock } from 'helpers/birds';

// One audio element for the whole site, so one bird sings at a time.
// 'blocked' means the browser wants a tap before it allows sound.
export type Status = 'idle' | 'loading' | 'playing' | 'error' | 'blocked';
type State = { eBird: string; clip: number; status: Status; seconds: number };
type Player = State & {
  /** Start, or stop if this one is already on. */
  toggle: (eBird: string, clip?: number) => void;
  /** Start from the beginning, whatever was playing. */
  start: (eBird: string, clip?: number) => void;
  /** Download ahead of time, so `start` has no wait. */
  prepare: (eBird: string, clip?: number) => void;
};

const IDLE: State = { eBird: '', clip: 0, status: 'idle', seconds: 0 };
const PlayerContext = createContext<Player>({ ...IDLE, toggle: () => {}, start: () => {}, prepare: () => {} });
export const usePlayer = () => useContext(PlayerContext);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const audio = useRef<HTMLAudioElement | null>(null);
  const request = useRef(0);
  const [state, setState] = useState<State>(IDLE);
  const current = useRef(state);
  current.current = state;

  useEffect(() => {
    const el = new Audio();
    audio.current = el;
    const tick = () => setState(s => (s.status === 'playing' ? { ...s, seconds: el.currentTime } : s));
    const end = () => setState(IDLE);
    el.addEventListener('timeupdate', tick);
    el.addEventListener('ended', end);
    return () => el.pause();
  }, []);

  const prepare = useCallback((eBird: string, clip = 0) => {
    if (clip < clipCount(eBird)) fetch(clipUrl(eBird, clip)).catch(() => {});
  }, []);

  // Phones allow sound only while the tap is being handled, so `play` is called straight away with no wait before it.
  const start = useCallback(async (eBird: string, clip = 0) => {
    const el = audio.current;
    if (!el || clip >= clipCount(eBird)) return;
    const id = ++request.current;
    const show = (status: Status) => { if (id === request.current) setState({ eBird, clip, status, seconds: 0 }); };
    show('loading');
    el.src = clipUrl(eBird, clip);
    try {
      await el.play();
      show('playing');
    } catch (e) {
      show((e as Error).name === 'NotAllowedError' ? 'blocked' : 'error');
    }
  }, []);

  const toggle = useCallback((eBird: string, clip = 0) => {
    const now = current.current;
    if (now.eBird !== eBird || now.clip !== clip || (now.status !== 'playing' && now.status !== 'loading')) return start(eBird, clip);
    request.current++;
    audio.current?.pause();
    setState(IDLE);
  }, [start]);

  const value = useMemo(() => ({ ...state, toggle, start, prepare }), [state, toggle, start, prepare]);
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
};

const WORDS: Partial<Record<Status, string>> = { loading: 'Loading', error: 'Did not load', blocked: 'Press again' };

export const PlayButton: React.FC<{ eBird: string; clip?: number; name: string; label?: string }> = ({ eBird, clip = 0, name, label = 'Play' }) => {
  const p = usePlayer();
  if (clip >= clipCount(eBird)) return <span className="no-clip">No clip yet</span>;
  const status = p.eBird === eBird && p.clip === clip ? p.status : 'idle';
  const on = status === 'playing' || status === 'loading';
  return (
    <button type="button" className="play" data-status={status} onClick={() => p.toggle(eBird, clip)} aria-label={`${on ? 'Stop' : 'Play'} ${name}`}>
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="currentColor">{on ? <rect x="1" y="1" width="8" height="8" /> : <path d="M1.5 0v10L10 5z" />}</svg>
      <span>{status === 'playing' ? `Stop ${clock(p.seconds)}` : WORDS[status] ?? label}</span>
    </button>
  );
};
