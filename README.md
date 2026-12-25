# NZ Bird Sound Database, web client

**Live at [nzbirddatabase.com](https://nzbirddatabase.com)**

The React client. Press a pixel bird and it sings while another takes its place. Browse the birds, play a few
good clips of each, record or upload a sound to have a model match it, or describe a bird in plain
words and get ranked matches.

Part of a four-repository project:

| Repository | What it holds |
|---|---|
| [NZBirdSoundDatabase-AWS](https://github.com/giddypergrid/NZBirdSoundDatabase-AWS) | The deployed backend, ECS Fargate, and the test suites. **Start here.** |
| [NZBirdSoundDatabase-Backend](https://github.com/giddypergrid/NZBirdSoundDatabase-Backend) | The Django REST application and the machine learning pipeline |
| [NZBirdSoundDatabase-Prep](https://github.com/giddypergrid/NZBirdSoundDatabase-Prep) | Data preparation and model training |
| this one | The client |

## Three ways to find a bird

```
  by name              "kea"            ──►  text match on common, scientific and group names
  by description       "screeches       ──►  trained word weights rank the birds inside the
                        at night"            browser, from one file in public/search
  by sound             record or upload ──►  BirdNET features and a trained model return five of 59 birds
```

The description search is the one worth trying. Nobody remembers a species name, but most people can
describe what they heard.

## Notes on the client

Every species carries a one-line character description as well as a formal one, "a suited-up
hooligan singing opera before picking a fight" for the Australian magpie. Those exist because a grid
of 138 scientific names is unreadable, and a person scanning for the bird in their garden needs
something they can match against a memory.

The sound match can answer `503` on purpose when the backend is shedding load, so the client handles
that as a normal state and asks the user to retry, rather than surfacing an error.

The description search loads its file when a visitor opens "By description". When that fails, it looks
for the same words in the texts that came with the birds. `src/helpers/describeSearch.ts` holds all of it.

## Photos and clips

Photos and clips are static files in `public/birds/<eBird code>/`, next to an `info.json` with the
credit, licence and source of each one. The bird page shows those under the photo and beside the clip.
`src/data/media.json` holds how many of each a bird has, and `src/data/newSpecies.json` holds the
species that are listed here and are not in the API yet, so the sound match does not know them.

`node scripts/build-media.mjs <photos folder> <audio folder>` rebuilds all of that from the checked
source folders.

The birds are drawn in `src/data/sprites.ts`, one character per pixel.

## Running it

```
npm install
REACT_APP_API_BASE_URL=https://api.nzbirddatabase.com/birds/api npm start
```

---

React, TypeScript, Create React App. Talks to `api.nzbirddatabase.com`.
