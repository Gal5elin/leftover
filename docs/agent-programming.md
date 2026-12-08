# Agentno programiranje

## Orodje in potek

- Codex, model GPT-6.1-Sol (potrdil uporabnik iz izbirnika seje).
- Lokalna veja `feat/agent-programming`; agent ne izvaja pushov ali mergea.
- Uporabnik je 2026-12-02 potrdil načrt US-10 z »ok. implement now«.
- Uporabljeni skill `add-frontend-feature` je usmeril ločitev čiste logike v
  `meal-suggestions.ts`, uporabo obstoječega API odjemalca in UI gradnikov,
  `$derived`, ohranitev Zod validacije in injiciranje datuma v teste.
- Trije vsebinski uporabnikovi popravki/usmeritve: odstranitev prve nedelujoče
  konfiguracije, opustitev nepotrebnega Playwrighta in zahteva, naj končna
  minimalna konfiguracija vseeno izpolni zahteve naloge.
- Ročna posega uporabnika: odstranitev prve `.codex/` mape in omogočanje polnega
  dostopa za preverjanje pakiranja. Model je sporočil uporabnik. PR še čaka na osebni pregled.
- AGENTS.md zaradi teh povratnih informacij zahteva majhno projektno konfiguracijo,
  prepoveduje Playwright za to nalogo in vse pushe prepušča uporabniku.

## Minimalna projektna konfiguracija

`.codex/config.toml` je preverjen z lokalnim Codex CLI 0.173.0. Profil `leftover`
dovoljuje pisanje v workspace, izključi omrežje za sandbox ukaze in zavrne branje
projektnih `.env*`, zasebnih ključev in `.aws` vsebine. Uporabljeni so glob vzorci,
ker je neposredna prepoved neobstoječega direktorija pri preverjanju povzročila
napako bwrap; z glob vzorci se sandbox uspešno zažene.

Pravila v `.codex/rules/safety.rules` prepovedujejo neposredne push, hard reset,
git clean in rm -rf/-fr ukaze. Prefix pravila omejujejo izvajanje zunaj sandboxa;
niso popoln analizator poljubnih skript. Agent jih ne sme obiti prek drugih orodij.
Konfiguracija ne spreminja globalnih nastavitev. Gostiteljska aplikacija in izrecni
full-access argumenti imajo lahko drugačne učinkovite omejitve; preveri `/status`.

Edini `PostToolUse` hook po `apply_patch`, `Write`, `Edit` ali `Bash` zažene
`scripts/format-agent-changes.mjs`. Formatira samo obstoječe spremenjene izvorne
JS/TS/Svelte/CSS datoteke, preveri pot in uporabi nameščeni Prettier. Ne namešča
paketov, ne poganja testov in ne interpretira vsebine tool dogodka kot ukaz.
Uporabnik mora v zaupanja vredni lokalni CLI seji definicijo pregledati in ji
zaupati prek `/hooks`; skripta in dejanski hook ukaz sta preverjena samostojno.
Zaupanja hooku nismo samodejno zapisovali v uporabnikove nastavitve.

## MCP in dokaz uporabe

Projektni `project_docs` uporablja pripeti
`@modelcontextprotocol/server-filesystem@2.4.1` prek stdio, omejen na `docs/`.
V Codex izpostavi le `read_text_file`, `list_directory` in `search_files`.
Agent tako prek MCP dostopa do uporabniških zgodb in ADR pred odločitvami.
Avtentikacija ni potrebna; konfiguracija ne vsebuje skrivnosti.

Dne 2026-12-02 je `python3 scripts/check-agent-setup.py` prebral dejansko
konfiguracijo prek `codex mcp get project_docs --json`, vzpostavil MCP povezavo,
izvedel `initialize`, `tools/list` in `tools/call` → `read_text_file` za
`docs/05-uporabniske-zgodbe.md` ter v rezultatu preveril US-10. Strežnik se je
identificiral kot `secure-filesystem-server`. Poskus branja `package.json` zunaj
`docs/` je bil zavrnjen. S tem je konfigurirani strežnik tudi dejansko uporabljen.

V začetni seji je bil dodatno uporabljen GitHub MCP `get_file_contents` za
`Gal5elin/leftover`, `.github/workflows/ci-cd.yml`, `refs/heads/main`, commit
`a61fc8754e33d3e84b477d2830c86ad2f3f2ff53`. To je potrdilo jobe lint/build/test
in deploy ob pushu na main. Projektni docs MCP omogoča ponovitev brez GitHub tokena.

## Preverjanje

- `python3 scripts/check-agent-setup.py`: realen MCP klic in zavrnitev dostopa zunaj docs;
  Codex execpolicy zavrne push, rm -rf in hard reset, brez izvajanja teh ukazov;
  sandbox zavrne sintetične skrivnosti in še vedno bere AGENTS.md;
  dejanski hook ukaz formatira datoteko v začasnem Git repozitoriju in prenese odstranitev datoteke.
- Node 24.23.0, pnpm 11.9.0: lint, test:cov, build in package:deploy so uspeli pri implementaciji.
- 64 testov: 40 frontend, 24 backend; 18 novih. Novi modul: 100 % vrstic/stavkov/funkcij, 95,45 % vej.
- Lokalno je uporabljena zastavica `--config.verify-deps-before-run=false` zaradi preverjanja
  lokalne namestitve pnpm; CI workflow in pragovi pokritosti so nespremenjeni.
- Prvo pakiranje je padlo zaradi sandbox `spawnSync git EPERM`; po omogočenem dostopu
  in dopolnitvi offline predpomnilnika je uspelo. Začasni Node 24 je preverjen z uradnim SHA-256 seznamom.
- Playwright ni bil uporabljen za UI preverjanje. Začasni paket in preneseni browserji so odstranjeni;
  package.json in lockfile nista spremenjena. Obstoječe omembe Vitest browser peer dependency v lockfile niso nova odvisnost.

## Ročni pregled pred združitvijo

- Dodaj živila z roki včeraj, danes, +3 in +4 dni ter brez roka. Predlogi novega obroka
  vključujejo samo danes do +3, največ pet, urejenih po roku.
- Klikni predlog, preveri količino/enoto, zmanjšaj količino, odstrani sestavino in preveri ponoven predlog.
  Shrani in preveri prikaz obroka.
- Preveri prazno zalogo, napako API in »Poskusi znova« ter ohranitev ročnega vnosa.
- Zapri/odpri dialog in zamenjaj gospodinjstvo: predlogi morajo pripadati trenutnemu gospodinjstvu.
- Gost ne more ustvariti obroka; pri urejanju se predlogi ne prikazujejo. Preveri tudi ozek zaslon.

Ročni UI pregled, zaupanje hooku v uporabnikovi CLI seji, push, oddaljeni CI,
osebni pregled PR in merge so uporabnikovi naslednji koraki. Po nastanku PR pripravimo
Moodle `.txt` z dejanskima povezavama do repozitorija in PR.

## Viri nastavitev

- [Codex hooks in pregled zaupanja](https://learn.chatgpt.com/docs/hooks).
- [Codex command rules in execpolicy preverjanje](https://learn.chatgpt.com/docs/agent-configuration/rules).
- [Schema uporabljene različice Codex 0.173.0](https://github.com/openai/codex/blob/rust-v0.173.0/codex-rs/core/config.schema.json).

Po dodani končni konfiguraciji so bila ponovljena vsa štiri preverjanja z Node 24.23.0
in pnpm 11.9.0. Rezultati so shranjeni v lokalnih `/tmp/leftover-setup-*.log`;
preverjanje konfiguracije je ponovljivo z zgoraj navedenim skriptom.

## Nadaljevanje: US-09 (2026-12-08)

Za prvo točko nadaljevalne naloge smo izbrali rezervacije živil. Specifikacija,
načrt, naloge, dejanski rezultati in ročni pregled so v
[002-stock-reservations](specs/002-stock-reservations/plan.md).
Uporabnik je pregledal načrt in izvedbo potrdil z »ajde naredi. cim bolj simpl
nena kompliciraj«. Delo je na veji `feat/009-stock-reservations`.

Skill `add-api-endpoint` je usmeril ločitev poizvedbe v repository, izračuna v
poslovno logiko in dokumentiranje novih odzivnih polj v Swaggerju. Skill
`add-frontend-feature` je usmeril uporabo obstoječega prikaza zaloge in čistih
funkcij predlogov s testi. Rezervacije računamo iz obstoječih nepripravljenih
obrokov brez nove tabele ali migracije. Gost lahko odpre prikaz rezervacij.
Predlogi US-10 prenesejo samo prosto količino.

Dodali smo devet testov; skupaj jih uspe 73. Lint, testi s pokritostjo in gradnja
uspejo. Pakiranje pade zaradi gostiteljskega `spawnSync git EPERM`; ročni UI
pregled, preverjanje z Node 24 in oddaljeni CI še čakajo. Navodil in skillov ni
bilo treba dopolniti. MCP strežnik za aplikacijo ni del tega koraka.
