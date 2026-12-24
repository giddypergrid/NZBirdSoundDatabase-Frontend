import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Shell, { usePage } from 'components/Shell';

const DATASET = 'https://www.kaggle.com/datasets/ollypowell/new-zealand-bird-sound';
const EMAIL = 'sunziyuan000@gmail.com';

const LegalPage: React.FC = () => {
  const { hash } = useLocation();
  usePage('Credits, privacy and contact, NZ Bird Sound Database');
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);

  return (
    <Shell>
      <div className="wrap prose">
        <h1>Credits, privacy and contact</h1>
        <p className="jump"><a href="#data">Credits and licences</a> <a href="#privacy">Privacy</a> <a href="#terms">Terms</a> <a href="#contact">Contact</a></p>

        <section id="data">
          <h2>Credits and licences</h2>
          <p>
            Photos come from people who share their sightings on <a href="https://www.inaturalist.org/">iNaturalist</a> and <a href="https://commons.wikimedia.org/">Wikimedia Commons</a> under
            Creative Commons licences. The photographer, licence and original page are named under the photo on the bird’s own page. Photos were made smaller to load faster, and a few were cropped.
          </p>
          <p>
            Sound clips come from the <a href="https://www.doc.govt.nz/nature/native-animals/birds/bird-songs-and-calls/">Department of Conservation</a> (Crown copyright, CC BY 4.0) and from
            recordists on iNaturalist and Wikimedia Commons, with a few from the field recordings named below. Each clip names its recordist, licence and source on the bird’s page. Clips were cut shorter, faded at the ends and brought to an even loudness.
          </p>
          <p>
            Many of these licences allow non-commercial use only. Follow the link beside a photo or clip before you reuse it.
          </p>
          <p>
            The matching model learned from <a href={DATASET}>New Zealand Wildlife Short Sound Crops</a> by Olly Powell, published on Kaggle on behalf of the Department of Conservation
            under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Part of that set was cut from <a href="https://xeno-canto.org/">xeno-canto</a> recordings, which carry their own licences.
          </p>
          <p>
            The code is on GitHub, <a href="https://github.com/giddypergrid/NZBirdSoundDatabase-Frontend">website</a> and <a href="https://github.com/giddypergrid/NZBirdSoundDatabase-Backend">server</a>.
          </p>
        </section>

        <section id="privacy">
          <h2>Privacy</h2>
          <p>This is a non-commercial educational project. It has no accounts, no analytics, no advertising, no cookies and no browser storage.</p>
          <p>When you match a sound, the recording goes to the server for that one job and is not kept.</p>
        </section>

        <section id="terms">
          <h2>Terms</h2>
          <p>The site is for learning and research. A computer model makes the matches and it can be wrong, so ask an expert when the answer matters.</p>
          <p>Please do not upload unlawful content or try to disrupt the service. The site comes as it is, without warranty, and may change or close.</p>
        </section>

        <section id="contact">
          <h2>Contact</h2>
          <p>Questions, corrections and takedown requests are welcome at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
        </section>
      </div>
    </Shell>
  );
};

export default LegalPage;
