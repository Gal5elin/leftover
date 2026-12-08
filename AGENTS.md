# Navodila za agente

## Projekt in kontekst

- Leftover: pnpm workspace; SvelteKit/Svelte 5 frontend, NestJS backend, PostgreSQL/TypeORM.
- Pred spremembo preberi README.md in ustrezno zgodbo v docs/05-uporabniske-zgodbe.md.
- Za podatkovni model preberi docs/03-podatkovni-model.md; za arhitekturo docs/04-arhitektura-in-tehnoloski-sklad.md.
- Pred arhitekturnimi odločitvami preberi ustrezne docs/adr/*.md; uporabi obstoječo ADR predlogo.
- Za uporabniški vmesnik preglej docs/06-wireframes.md in docs/wireframes/.
- Aktivna specifikacija, načrt in naloge: docs/specs/001-meal-expiry-suggestions/.
- Pred implementacijo nove zgodbe naj uporabnik pregleda tehnični načrt; status pregleda zapiši v plan.md.

## Struktura

- frontend/src/routes/: poti in nalaganje podatkov; frontend/src/lib/features/: funkcionalnosti.
- frontend/src/lib/shared/: skupni API odjemalec, UI gradniki in pomožne funkcije.
- backend/src/modules/: controller, service, repository, DTO in mapper po funkcionalnostih.
- backend/src/utils/: skupne vloge, tipi, guardi in dekoratorji.
- backend/libs/db/: entitete, podatkovni vir in migracije.
- mcp-server/: lokalni aplikacijski MCP prek obstoječega API; zagon in okolje v mcp-server/README.md.
- scripts/: priprava in preverjanje namestitve; .github/workflows/: obstoječi CI/CD.
- .agents/skills/: ponovljiva postopka add-api-endpoint in add-frontend-feature.
- .codex/config.toml: MCP, sandbox in formatter hook; .codex/rules/: omejitve ukazov.
- docs/agent-programming.md: potek dela, dokazi in ročni pregled.

## Ukazi (iz korena, Node.js 24 in pnpm 11.9.0)

- Namestitev: `pnpm install --frozen-lockfile`.
- Celoten Docker razvoj: `pnpm docker:up` (okolje pripravi uporabnik po README).
- Samo baza: `pnpm db:up`; obe aplikaciji: `pnpm dev`.
- Frontend: `pnpm --filter frontend dev`; backend: `pnpm --filter backend dev`.
- Frontend lint + Svelte/TypeScript: `pnpm --filter frontend lint`.
- Backend lint: `pnpm --filter backend lint`.
- Frontend testi: `pnpm --filter frontend test`; backend testi: `pnpm --filter backend test`.
- Pred oddajo VEDNO sam zaženi `pnpm lint`, `pnpm test:cov`, `pnpm build` in `pnpm package:deploy`.
- Formatiraj le spremenjene datoteke: `pnpm exec prettier --write <poti>`.
- Za preverjanje formata uporabi `pnpm exec prettier --check <poti>`.
- Zapiši dejanske rezultate; če ukaza ne moreš izvesti, navedi razlog, ne trdi, da je uspel.
- Ne nižaj pragov pokritosti (90 % vrstic/stavkov/funkcij, 85 % vej) za odpravo padca.

## Konvencije

- TypeScript; 2 presledka, enojni narekovaji, podpičja; uporabi obstoječi Prettier.
- Datoteke in direktoriji: kebab-case; razredi/tipi PascalCase; funkcije/spremenljivke camelCase.
- Testi: *.spec.ts ob modulu; Vitest. Preverjaj vedenje in robne primere.
- Svelte 5: $props, $state, $derived; obstoječi UI gradniki in slovenska besedila.
- Med frontend funkcionalnostmi uvažaj prek njihovega index.ts; ohrani obstoječe .js končnice uvozov.
- Backend: controller za HTTP, service za pravila, repository za bazo; DTO validacija in Swagger.
- Vse podatke omeji na trenutno gospodinjstvo; ohrani JWT, HouseholdGuard in pravice gostov.
- Za datume ne uporabljaj razlike v milisekundah za štetje koledarskih dni; upoštevaj časovni pas domene.

## Varnost in oddaja

- Delaj na ločeni veji, oddaja prek PR v main. Uporabnik izvaja VSE pushe.
- Pri ustvarjanju PR izrecno nastavi ciljni repozitorij `Gal5elin/leftover` in base `main`; ne uporabi privzetega izvornega repozitorija forka.
- Ne izvajaj git push (tudi prek MCP), force-push, merge ali produkcijske namestitve.
- Ko je potreben push, ustavi delo in podaj uporabniku točen ukaz; nadaljuj po njegovi potrditvi.
- Brez izrecne potrditve ne spreminjaj backend/libs/db/migrations/, .github/workflows/,
  .env*, Dockerfile datotek, docker-compose.yml ali Railway/deploy konfiguracije.
- Uporabnik je naknadno odobril minimalno projektno konfiguracijo za izpolnitev naloge. Ohrani .codex/ majhen; globalne konfiguracije ne spreminjaj.
- Ne beri ali izpisuj .env, zasebnih ključev, .aws/ ali drugih poverilnic. Obliko spremenljivk poišči v README.
- Projektni MCP project_docs bere dokumentacijo v docs/ prek pripetega filesystem strežnika; nima poverilnic. V Codex so izpostavljena samo orodja za branje, seznam in iskanje.
- Aplikacijski MCP `leftover` bere prijavne podatke ločenega računa iz okolja. Ne izpisuj poverilnic ali JWT; primer s pravim backendom loči od testov z nadomeščenim API.
- Ne izvajaj rm -rf, git reset --hard ali drugih ukazov, ki odstranijo uporabnikovo delo.
- Lokalni Codex CLI 0.173.0+ uporablja profil leftover: pisanje v workspace, omrežje izklopljeno, prepoved branja projektnih .env*, *.pem, *.key in imen zasebnih SSH ključev ter .aws vsebine.
- .codex/rules/safety.rules prepoveduje neposredne push, hard reset, git clean in rm -rf/-fr ukaze. Pravila veljajo za odločitve zunaj sandboxa; niso splošen analizator skript. Ne obidi jih prek interpretorja ali drugega orodja.
- Projektna konfiguracija velja v zaupanja vredni lokalni CLI seji; gostiteljske nastavitve ali full-access zastavice jo lahko preglasijo. Preveri /status. Ne uporabljaj obhoda sandboxa.
- Edini PostToolUse hook po urejanju formatira spremenjeno izvorno kodo; ne namešča odvisnosti in ne izvaja testov. Pred uporabo uporabnik v /hooks pregleda in zaupa definiciji.
- Ponovljivo preverjanje nastavitev: `python3 scripts/check-agent-setup.py` (Python 3.11+, lokalni Codex, Node.js in nameščene odvisnosti).

- Za to nalogo ne nameščaj ali uporabljaj Playwrighta; uporabnik želi obstoječe teste in ročni UI pregled.
