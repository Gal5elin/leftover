# Aplikacijski MCP: izvedba in dokazi

Veja: `feat/application-mcp`. Drugi del nadaljevalne naloge, ločen od US-09.

## Obseg

Uradni TypeScript SDK 1.32.2, lokalni stdio, tri orodja (`list_households`,
`list_food_items`, `add_food_item`) in vir `leftover://data-model`. Backend
uporablja obstoječi JWT in pravice. Poverilnice ločenega računa pridejo iz okolja.
Odločitev: [ADR 0007](../../adr/0007-lokalni-mcp-prek-obstojecega-api.md).

## Naloge

- [x] Pregled obstoječe prijave in API za gospodinjstva ter zalogo.
- [x] Ločena veja, uradni SDK, pnpm workspace in lockfile.
- [x] Tri orodja z opisi, shemami in validacijo.
- [x] Vir s podatkovnim modelom, enotami in pravili dostopa.
- [x] Prijava prek okolja, JWT v pomnilniku, obnova ob HTTP 401, varna sporočila napak.
- [x] Projektna konfiguracija Codexa brez skrivnosti.
- [x] README z zagonom in primerom agentove uporabe ter ponovljivim MCP odjemalcem.
- [x] 26 testov MCP, vhodnih podatkov in API odjemalca.
- [x] Dejanska stdio inicializacija in tools/list s sintetičnimi podatki.
- [x] Izvedeni vsi štirje zahtevani ukazi; dejanski rezultati spodaj.
- [x] Uporabnik je sporočil, da je ustvaril račun `codex` in gospodinjstvo `test`.
- [ ] Uporabnik nastavi e-pošto in geslo v okolje ter zažene novo sejo agenta.
- [ ] Dejanska agentova uporaba s pravim API: najmanj dva klica orodij in dokaz rezultatov.
- [ ] Ponovitev običajne gradnje ter pakiranja v uporabnikovem lokalnem okolju.
- [ ] Uporabnikov push, PR v `Gal5elin/leftover`, CI in pregled.
- [ ] Datoteka za Moodle z dejanskima povezavama do PR.

## Rezultati 2026-12-08

- `pnpm install --no-frozen-lockfile`: uspešno izvedel uporabnik; v agentski
  seji npm ni dosegljiv. Lockfile vsebuje novi paket in SDK, obstoječe različice ostanejo.
- `pnpm lint`: uspešno za backend, frontend in MCP.
- `pnpm test:cov`: uspešno, skupaj 99 testov (32 backend, 41 frontend, 26 MCP).
- MCP preverjana modula: 100 % vrstic, stavkov, funkcij in vej. Pragovi so
  90/90/90/85 in niso znižani.
- `pnpm build`: izvedeno, neuspešno zaradi `EACCES` pri odstranjevanju stare
  Dockerjeve `backend/dist/libs`. Backend v tem PR ni spremenjen.
- `pnpm --filter leftover-mcp build` in `pnpm --filter frontend build`: uspešno.
- Backend TypeScript preverjanje z izhodom v `/tmp/leftover-mcp-backend-build`:
  uspešno; obstoječe Dockerjeve izhodne mape nismo spreminjali.
- `pnpm package:deploy`: izvedeno, neuspešno pri `spawnSync git EPERM` tudi
  pri odobrenem zagonu. Produkcijska namestitev ni bila izvedena.
- Glavna preverjanja uporabljajo obstoječi Node 26.13.1 in pnpm 11.9.0. Poskus
  preusmeritve pnpm na začasni Node 24 se ni odzival in je bil prekinjen;
  celotno preverjanje z Node 24 še ni potrjeno.
- Dejanski zgrajeni `dist/index.js` je prek stdin prejel `initialize` in
  `tools/list` ter vrnil MCP odgovor s tremi shemami orodij. Uporabljene so bile
  sintetične poverilnice, prijave in API klicev ni bilo.
- Testi MCP protokola prek uradnega odjemalca in `InMemoryTransport` uspejo;
  zagon podprocesa prek `StdioClientTransport` se v tej agentski seji zapre.
  Zato neposrednega `demo` s pravim API še ne označujemo kot opravljenega.

## Navodila in ročni posegi

Uporabnik je pripravil račun ter testno gospodinjstvo, pri lokalni bazi je
izbral drug zunanji port zaradi že zasedenega 5432, nato pa namestil odvisnosti
v svojem terminalu. Geslo in e-pošta nista zapisana v repozitorij ali pogovor.

AGENTS.md zdaj izrecno zahteva ciljni repozitorij `Gal5elin/leftover` pri PR,
ker je uporabnik pri prejšnjem PR opazil napačno privzeto usmeritev na izvorni
repozitorij. Dodana sta pot do MCP ter pravilo, naj se pravi API prikaz jasno
loči od sintetičnih testov. Uporabljen je skill `openai-docs` za preverjanje
projektne MCP konfiguracije; API in frontend skilla nista potrebna, ker backend
in uporabniški vmesnik ostaneta nespremenjena.

## Popravek zagona po uporabnikovem pregledu

Uporabnik uporablja fish in je v `/mcp` opazil `failed (0 tools)`. Prvotna
izvedba je že ob inicializaciji zahtevala veljavno e-pošto in geslo. Nastavitve
zdaj preverimo šele ob prvem API klicu; katalog orodij in vir delujeta tudi brez
poverilnic. Napaka API jasno zahteva registrirano e-pošto namesto prikaznega
imena. README vsebuje fish ukaze in diagnostiko zagona.

Dodani so trije regresijski testi (skupaj 29 MCP oziroma 102 v projektu).
Ponovljena `pnpm lint` in `pnpm test:cov` uspeta, prav tako ločena gradnja MCP.
Zgrajeni strežnik je prek dejanskega stdio brez prijavnih podatkov uspešno
vrnil tri orodja; `list_households` je vrnil varno konfiguracijsko napako brez
poskusa prijave. Običajna gradnja in pakiranje ostajata blokirana z že opisanima
napakama dovoljenj. Pravi prikaz v uporabnikovi novi seji Codexa še čaka.
