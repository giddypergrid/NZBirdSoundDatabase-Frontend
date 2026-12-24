import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Photo from 'components/Photo';
import { PlayButton, usePlayer } from 'components/Player';
import Shell, { usePage } from 'components/Shell';
import Singer from 'components/Singer';
import { Credit, clipCount, photoCount, useBirdMedia } from 'data/media';
import { SPRITES } from 'data/sprites';
import { birdName, clock } from 'helpers/birds';
import { useBirds } from 'hooks/useBirds';

const Credits: React.FC<{ of: Credit }> = ({ of }) => (
  <>{of.by}, {of.licUrl ? <a href={of.licUrl}>{of.lic}</a> : of.lic}{of.src && <>, <a href={of.src}>source</a></>}</>
);

const BirdPage: React.FC = () => {
  const { eBird = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { birds, isLoading, isError } = useBirds();
  const { data: media } = useBirdMedia(eBird);
  const { eBird: singing, status } = usePlayer();
  const bird = birds.find(b => b.eBird === eBird);
  usePage(bird ? `${birdName(bird)}, NZ Bird Sound Database` : 'NZ Bird Sound Database');

  if (!bird) {
    return (
      <Shell>
        <div className="wrap plain">
          <h1>{isLoading ? 'Loading' : isError ? 'The birds did not load. Reload to try again.' : 'That bird is not in the database'}</h1>
          <p><Link to="/">All birds</Link></p>
        </div>
      </Shell>
    );
  }

  const photos = photoCount(eBird);
  const clips = clipCount(eBird);
  const shown = Math.min(Math.max(0, Number(params.get('photo')) || 0), Math.max(0, photos - 1));
  const photo = media?.photos[shown];
  const pick = (i: number) => setParams(i ? { photo: String(i) } : {}, { replace: true, preventScrollReset: true });

  return (
    <Shell>
      <div className="band">
        <div className="wrap hello">
          <div className="frame">
            {SPRITES[eBird] && <span className="sitter"><Singer id={eBird} on={singing === eBird && status === 'playing'} /></span>}
            <Photo bird={bird} index={shown} width={460} height={307} large focus={photo?.focus} className={photo && photo.h > photo.w ? 'tall' : undefined} />
            {photo && <p className="credit">Photo <Credits of={photo} /></p>}
            {photos > 1 && (
              <div className="thumbs">
                {Array.from({ length: photos }, (_, i) => (
                  <button key={i} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={i === shown} onClick={() => pick(i)}><Photo bird={bird} index={i} focus={media?.photos[i]?.focus} width={66} height={44} alt="" /></button>
                ))}
              </div>
            )}
          </div>
          <div>
            <h1>{birdName(bird)}</h1>
            <p className="sci">{bird.scientific_name}</p>
            {bird.naughty_description && <p className="speech">I’m {bird.naughty_description}.</p>}
            <PlayButton eBird={eBird} name={birdName(bird)} label="Hear me" />
          </div>
        </div>
      </div>
      <div className="wrap notes">
        <article>
          <h2>About</h2>
          <p>{bird.description}</p>
          <h2>Call</h2>
          <p>{bird.sound_description}</p>
          <p><Link to="/">All birds</Link></p>
        </article>
        <section aria-labelledby="rec">
          <h2 id="rec">{clips === 0 ? 'Recordings' : clips === 1 ? 'One recording' : `${clips} recordings`}</h2>
          {clips === 0 ? <p>No recordings of this bird yet.</p> : (
            <ul className="clips">
              {Array.from({ length: clips }, (_, i) => {
                const c = media?.clips[i];
                return (
                  <li key={i}>
                    <PlayButton eBird={eBird} clip={i} name={c ? `${birdName(bird)}, ${c.label}` : birdName(bird)} />
                    <div>{c ? <>{c.label}, {clock(Math.round(c.secs))}<small><Credits of={c} /></small></> : 'Loading'}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Shell>
  );
};
export default BirdPage;
