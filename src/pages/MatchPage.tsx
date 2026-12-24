import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Shell, { usePage } from 'components/Shell';
import Photo from 'components/Photo';
import Singer from 'components/Singer';
import { clipCount, clipUrl } from 'data/media';
import { useApiBirds } from 'hooks/useBirds';
import { birdName, byName } from 'helpers/birds';
import { classifyApi } from 'services/api';
import { Bird, ClassifyPrediction } from 'types/bird';

const EXTENSIONS = ['.wav', '.flac', '.mp3', '.ogg', '.m4a'];
const MAX_SECS = 60;
const SAMPLE = 'morepo2';

const MAX_BYTES = 5 * 1024 * 1024;

// The model's own list, copied from class_mapping.json on the server. Change it when the model is trained again.
const MATCHED = new Set(('ausmag2 auspip3 blkswa cangoo comcha commyn comred coopet criros2 dobplo1 dunnoc1 easros1 eurgol eurgre1 eursta fernbi1 gretea1 grskiw1 gryger1 kea1 '
  + 'kelgul kokako3 liskiw1 litpen1 lotkoe1 maslap1 morepo2 nezfal1 nezkak1 nezpig2 nezrob2 nezrob3 nibkiw1 parake parshe1 piesti1 pipipi1 purswa6 riflem1 sackin1 '
  + 'saddle2 shbcuc1 skylar sobkiw2 soioys1 soiwre1 sonthr1 spocra2 stitch1 tui1 varoys1 weka1 welswa1 weta whfter1 whiteh1 yefpar3 yellow2 yellow3').split(' '));

const recorderType = () =>
  ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
    .find(t => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) ?? '';

// Safari records MP4 audio. The server knows that as m4a.
const extensionFor = (mime: string) => (mime.includes('webm') ? 'webm' : mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : 'wav');

type Mic = 'idle' | 'asking' | 'recording' | 'denied';

const Result: React.FC<{ hit: ClassifyPrediction; bird?: Bird }> = ({ hit, bird }) => (
  <li>
    {bird && <Photo bird={bird} width={104} height={104} alt="" />}
    <div>
      <h3>{bird ? <Link to={`/bird/${hit.eBird}`}>{birdName(bird)}</Link> : hit.eBird}</h3>
      {bird && <p className="sci">{bird.scientific_name}</p>}
      <p className="score"><meter min={0} max={1} value={hit.confidence} aria-hidden="true" /> {(hit.confidence * 100).toFixed(1)}% sure</p>
    </div>
  </li>
);

const MatchPage: React.FC = () => {
  usePage('Match a sound, NZ Bird Sound Database');
  const { data: birds = [] } = useApiBirds();
  const byCode = useMemo(() => new Map(birds.map(b => [b.eBird, b])), [birds]);
  const [mic, setMic] = useState<Mic>('idle');
  const [left, setLeft] = useState(MAX_SECS);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hits, setHits] = useState<ClassifyPrediction[] | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const request = useRef(0);
  const answer = useRef<HTMLHeadingElement>(null);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    if (recorder.current?.state === 'recording') recorder.current.stop();
    recorder.current?.stream.getTracks().forEach(t => t.stop());
  }, []);

  useEffect(() => () => { request.current++; if (recorder.current) recorder.current.onstop = null; stop(); }, [stop]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const take = (f: File) => {
    request.current++;
    setBusy(false); setError(''); setHits(null);
    setFile(f);
    setUrl(URL.createObjectURL(f));
  };

  const choose = (f?: File) => {
    if (!f) return;
    if (!EXTENSIONS.some(e => f.name.toLowerCase().endsWith(e))) return setError(`That file type will not work. Use ${EXTENSIONS.map(e => e.slice(1).toUpperCase()).join(', ')}.`);
    if (f.size > MAX_BYTES) return setError('That file is over 5 MB. Cut it to the part with the bird and try again.');
    take(f);
  };

  const record = async () => {
    setError(''); setMic('asking');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = recorderType();
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorder.current = r;
      r.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      r.onstop = () => {
        const type = r.mimeType || mime || 'audio/wav';
        setMic('idle');
        take(new File(chunks, `recording.${extensionFor(type)}`, { type }));
      };
      r.start(100);
      setMic('recording');
      let secs = MAX_SECS;
      setLeft(secs);
      timer.current = setInterval(() => { setLeft(--secs); if (secs <= 0) stop(); }, 1000);
    } catch (e) {
      const { name, message } = e as Error;
      const denied = name === 'NotAllowedError';
      setMic(denied ? 'denied' : 'idle');
      if (!denied) setError(`The microphone did not start. ${message || name}`);
    }
  };

  const match = async (f: File) => {
    const id = ++request.current;
    setBusy(true); setError(''); setHits(null);
    try {
      const { data } = await classifyApi.classify(f);
      if (id !== request.current) return;
      setHits(data.top_predictions?.length ? data.top_predictions.slice(0, 5) : [{ eBird: data.eBird, confidence: data.confidence }]);
      setTimeout(() => answer.current?.focus(), 0);
    } catch (e) {
      if (id !== request.current) return;
      const r = (e as { response?: { status?: number; data?: { error?: string } } }).response;
      setError(r?.status === 429 ? 'Too many tries in a short time. Wait a minute, then match again.'
        : r?.status === 503 ? 'The server is busy. Try again in a minute.' : r?.data?.error || 'The match did not go through. Try again.');
    } finally {
      if (id === request.current) setBusy(false);
    }
  };

  const sample = async () => {
    try {
      const r = await fetch(clipUrl(SAMPLE));
      if (!r.ok) throw new Error();
      const f = new File([await r.blob()], 'morepork-sample.mp3', { type: 'audio/mpeg' });
      take(f);
      match(f);
    } catch { setError('The sample did not load. Try again.'); }
  };

  const known = byName(birds.filter(b => MATCHED.has(b.eBird)));

  return (
    <Shell>
      <div className="match-band">
        <div className="wrap match" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (mic !== 'recording') choose(e.dataTransfer.files?.[0]); }}>
          <div className="booth">
            <h1>Match a sound</h1>
            <p>Record a bird, or choose a file you already have. The five closest birds come back with a score.</p>
            <div className="ways">
              <button type="button" className="play big" data-status={mic === 'recording' ? 'playing' : 'idle'} disabled={mic === 'asking'} onClick={mic === 'recording' ? stop : record}>
                <span className="dot" aria-hidden="true" />{mic === 'recording' ? `Stop, ${left} seconds left` : mic === 'asking' ? 'Waiting for the microphone' : file ? 'Record again' : 'Record'}
              </button>
              <label className="pick">
                <span>Or choose a file</span>
                <input type="file" accept={EXTENSIONS.join(',')} disabled={mic === 'recording'} onChange={e => { choose(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>
            <p className="hint">WAV, FLAC, MP3, OGG or M4A, up to 5 MB. Dropping a file on this blue area works too.</p>
            {mic === 'denied' && <p className="alert" role="alert">The microphone is blocked. Allow it in the browser’s site settings, then press Record.</p>}
            {file && (
              <div className="take">
                <p>{file.name.startsWith('recording.') ? 'Your recording' : file.name}</p>
                <audio controls src={url} />
                <button type="button" className="play big" disabled={busy || mic === 'recording'} onClick={() => match(file)}>{busy ? 'Matching' : 'Match it'}</button>
              </div>
            )}
            {!file && mic === 'idle' && clipCount(SAMPLE) > 0 && <p>No bird nearby? <button type="button" className="linkish" onClick={sample}>Try it with a morepork</button></p>}
            {error && <p className="alert" role="alert">{error}</p>}
          </div>
          <div className="judge" aria-hidden="true"><Singer id="morepo2" on={busy || mic === 'recording'} /></div>
        </div>
      </div>
      <div className="wrap answers" aria-live="polite">
        {busy && <p className="wait">Listening to it now. The first match of the day takes up to a minute, and later ones a few seconds.</p>}
        {hits && (
          <>
            <h2 ref={answer} tabIndex={-1}>Closest birds</h2>
            <ol className="cards ranked">{hits.map(h => <Result key={h.eBird} hit={h} bird={byCode.get(h.eBird)} />)}</ol>
            <p>A computer model made these guesses, and it can be wrong. Listen to the bird’s own page to compare.</p>
          </>
        )}
      </div>
      <div className="wrap">
        <details className="known">
          <summary>Birds it can match{known.length > 0 && ` (${known.length})`}</summary>
          <p>The other birds have too few clear recordings for the model to learn from.</p>
          <ul>{known.map(b => <li key={b.eBird}><Link to={`/bird/${b.eBird}`}>{birdName(b)}</Link></li>)}</ul>
        </details>
      </div>
    </Shell>
  );
};

export default MatchPage;
