# Leftover MCP strežnik

Lokalni MCP strežnik v TypeScriptu z uradnim `@modelcontextprotocol/sdk` 1.32.2.
Uporablja stdio in obstoječi REST API; nima dostopa do baze in ne spreminja backenda.
Je del pnpm workspace. Potrebuje Node.js 24 in pnpm 11.9.0.

## Priprava računa in zagon

1. Zaženi aplikacijo po glavnem README: `pnpm docker:up`.
   Če port 5432 uporablja druga baza, uporabnik v svoji lokalni `.env` nastavi
   `DB_PORT=5433`. Docker backend do baze še vedno dostopa prek internega porta 5432.
2. V aplikaciji na `http://localhost:5173` registriraj ločen račun agenta
   (prikazno ime npr. `codex`) in ustvari testno gospodinjstvo `test`.
   Za prijavo se uporablja **e-pošta**, ne prikazno ime. Račun naj ima v testnem
   gospodinjstvu vlogo lastnik ali član; gost ne more dodajati živil.
3. V korenu projekta namesti odvisnosti in zgradi MCP:

   ```bash
   pnpm install --frozen-lockfile
   pnpm --filter leftover-mcp build
   ```

4. V lokalno `.env` v **korenu projekta** sam dodaj naslednje spremenljivke
   z dejansko registrirano e-pošto in geslom računa agenta:

   ```dotenv
   LEFTOVER_API_URL=http://localhost:3000
   LEFTOVER_AGENT_EMAIL=registrirana-eposta-agenta
   LEFTOVER_AGENT_PASSWORD="geslo-agenta"
   ```

   MCP ob zagonu sam prebere to datoteko in v svoje okolje prenese samo tri
   `LEFTOVER_*` nastavitve. Vrednosti iz datoteke imajo prednost pred starimi
   exporti v terminalu; drugih nastavitev, kot so podatki baze, ne prenese.
   Datoteka je izključena iz Gita. Agent je ne bere, ne spreminja in je ne izpisuje.
   Ročni `export` ali `set -gx` nista potrebna, zato je postopek enak za Bash in fish.
   Pot do `.env` je vezana na lokacijo strežnika, ne na delovni direktorij.

   `LEFTOVER_API_URL` je neobvezen (privzeto `http://localhost:3000`). Če lokalne
   `.env` ni, strežnik še vedno podpira neposredno nastavljene okoljske spremenljivke.
   E-pošta in geslo sta obvezna šele za API klice; katalog orodij in vir sta na
   voljo tudi brez njiju. Strežnik se prijavi z `POST /auth/login`, JWT hrani
   samo v pomnilniku in ga ob HTTP 401 enkrat obnovi.

5. Iz korena projekta zaženi `codex` in prek `/mcp` preveri povezavo `leftover`.
   Projektna `.codex/config.toml` že vsebuje ukaz za zagon. Po spremembi `.env`
   ponovno zaženi Codex, da MCP naloži nove nastavitve. Poverilnic ni treba
   vpisovati v konfiguracijo Codexa ali v pogovor.

Za samostojen zagon uporabi `pnpm --filter leftover-mcp start`. Strežnik čaka
na MCP sporočila na stdin; ni spletna stran. Na stdout piše samo MCP protokol.

## Orodja

| Orodje            | Argumenti                                                                         | Obstoječi API                     | Vedenje                                      |
| ----------------- | --------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------- |
| `list_households` | brez                                                                              | `GET /households`                 | Prebere gospodinjstva računa agenta.         |
| `list_food_items` | `householdId` (UUID), neobvezni `search` (do 100 znakov)                          | `GET /households/:id/food-items`  | Prebere zalogo, roke in rezervacije.         |
| `add_food_item`   | `householdId`, `name`, `quantity`, `unit`, `category`, neobvezni `expirationDate` | `POST /households/:id/food-items` | Doda živilo ali poveča količino iste serije. |

Vsako orodje ima opis in Zod shemo, ki jo SDK izpostavi kot JSON Schema.
Neveljavni argumenti se zavrnejo pred API klicem. UUID ni poljuben URL.
Ime po odstranitvi okoliških presledkov vsebuje 1–100 znakov. Količina mora
biti pozitivna, največ 9999999.999, z največ tremi decimalnimi mesti.
Enote so `kos`, `g`, `kg`, `ml`, `l`, `porcija`; kategorije in datumska oblika
so opisane v viru. Backend dodatno preveri JWT, gospodinjstvo in vlogo.

`add_food_item` spremeni dejansko zalogo in ni idempotenten. Po časovni ali
omrežni napaki ni samodejne ponovitve pisanja; najprej preveri zalogo.
HTTP 403 pomeni manjkajočo pravico, 404 pa nedostopno ali neobstoječe gospodinjstvo.

## Vir

`leftover://data-model` (`text/markdown`) vrne [data-model.md](data-model.md):
razmerja med računi, gospodinjstvi, zalogo, obroki in nakupovalnim seznamom,
enote, kategorije, rezervacije ter pravila dostopa. Branje vira ne zahteva API klica.

## Primer dejanske uporabe z agentom

V novi seji Codexa z aktivnim `leftover` MCP pošlji:

> Prek leftover MCP preberi podatkovni model in poišči gospodinjstvo test.
> Vanj dodaj 1 kos živila MCP testno živilo v kategoriji FRUIT, brez roka uporabe.
> Nato ponovno preberi zalogo in potrdi shranjeno količino. Uporabi MCP orodja,
> brez neposrednih HTTP ali SQL klicev.

Pričakovani potek: `list_households` → `add_food_item` → `list_food_items`.
Agent mora `householdId` vzeti iz prvega odgovora. Če obstaja več gospodinjstev
z imenom `test`, naj pred pisanjem zahteva izbiro. Za dokaz oddaje shrani izpis
klicev in rezultatov brez poverilnic; primera ne označi kot izvedenega vnaprej.

Za ponovljiv prikaz **MCP odjemalca** brez LLM je priložen tudi:

```bash
pnpm --filter leftover-mcp demo
```

Ta ukaz resnično doda en kos `MCP testno živilo` v edino gospodinjstvo `test`
računa agenta in izvede tri MCP klice prek stdio. Vsaka ponovitev lahko poveča
količino. Sam po sebi dokazuje delovanje MCP odjemalca, uporaba z agentom pa
se pokaže z zgornjim pozivom v Codexu.

## Preverjanje

```bash
pnpm lint
pnpm test:cov
pnpm build
pnpm package:deploy
```

MCP testi preverijo registracijo orodij in vira prek uradnega MCP odjemalca,
sheme, branje in pisanje, prijavo, obnovitev JWT ter napake. Uporabljajo
sintetične poverilnice in nadomeščeni API, zato ne dokazujejo prijave v pravo
aplikacijo. Dejanski račun in gospodinjstvo preveri zgornji agentov primer.

## Viri

- [Uradni TypeScript SDK v1](https://ts.sdk.modelcontextprotocol.io/server)
- [Codex MCP konfiguracija](https://developers.openai.com/codex/mcp/)

## Če `/mcp` pokaže `failed (0 tools)`

Iz korena projekta zaženi `pnpm --filter leftover-mcp build` in nato znova
zaženi Codex iz istega terminala. Preveri, da obstaja `mcp-server/dist/index.js`.
Za neposreden pregled zagona uporabi `node mcp-server/dist/index.js`: brez
napake mora čakati na vhodna MCP sporočila (prekini s Ctrl+C).

Prijava v backend ni del inicializacije MCP. Manjkajoča e-pošta ali geslo se
pokažeta kot napaka ob API klicu, ne kot prazni seznam orodij. Za prijavo vnesi
registrirano e-pošto računa, ne imena `codex`. Nastavitve vnesi v lokalno
projektno `.env`, nato ponovno zaženi Codex. Če prejšnja seja uporablja stare
exporte, jih bodo nastavitve iz datoteke ob novem zagonu prepisale.
