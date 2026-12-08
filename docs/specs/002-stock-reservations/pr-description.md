# Rezervacije zaloge za načrtovane obroke (US-09)

Pri načrtovanju obrokov se je celotna zaloga štela kot razpoložljiva tudi, ko so
jo že potrebovali drugi obroki. API zdaj izračuna prosto in rezervirano količino
iz nepripravljenih obrokov gospodinjstva. Zaloga ju prikaže ob razširitvi živila,
predlogi porabe US-10 pa uporabijo le prosto količino.

Primer: 500 g riža in obrok s 300 g pomenita 200 g proste zaloge. Drugi obrok
z 250 g prikaže 50 g primanjkljaja. Rezervacije se preračunajo po urejanju,
izbrisu ali pripravi obroka. Pretvorbe enot uporabljajo obstoječa pravila;
serije se rezervirajo po roku uporabe. Sprememba ne potrebuje migracije.

## Specifikacijski tok in agent

- Specifikacija in uporabnikov potrjeni načrt: `docs/specs/002-stock-reservations/`.
- Orodje: Codex; uporabljena skilla `add-api-endpoint` in `add-frontend-feature`.
- Uporabnikova usmeritev: čim preprostejša izvedba; izračun uporablja obstoječe podatke.
- AGENTS.md in skilla sta zadostovala; brez dodatnih pravil ali konfiguracije.
- Agent je popravil TypeScript napako opcijskih sestavin in lint opozorilo DTO.

## Preverjanje

- Uspešno: `pnpm lint`, `pnpm test:cov` (73 testov, 9 novih), `pnpm build`.
- Pokritost preverjanih modulov ostaja nad obstoječimi pragovi.
- `pnpm package:deploy` je bil izveden, vendar pade pri `spawnSync git EPERM`
  v gostiteljskem okolju. Pakiranje je treba ponoviti lokalno.
- Okolje: Node 26.13.1; preverjanje s projektnim Node 24 še čaka.
- Ročni UI pregled in oddaljeni CI še čakata; koraki so v `tasks.md`.
- Enotski testi ne dokazujejo delovanja HTTP guardov in prave baze.
