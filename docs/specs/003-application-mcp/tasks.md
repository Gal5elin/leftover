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
- [x] Uporabnik nastavi lokalno okolje in ponovno zažene MCP.
- [x] Dejanska agentova uporaba s pravim API: štirje uspešni klici 2026-12-09.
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

## Samodejna lokalna nastavitev (2026-12-09)

Po več neuspešnih poskusih prenašanja okolja iz fish je uporabnik izrecno
zahteval, naj MCP sam naloži nastavitve iz lokalne projektne `.env`; datoteko
uporabnik izpolni sam. Agent datoteke ni odprl ali spreminjal.

`local-env.ts` z vgrajenim Node `parseEnv` prebere lokalno datoteko ob zagonu
strežnika in demo odjemalca ter v okolje prenese samo tri `LEFTOVER_*` ključe.
Vrednosti iz datoteke prepišejo stare izvožene vrednosti; preostale nastavitve
ostanejo nespremenjene. Pot je določena glede na modul, zato ni odvisna od cwd.
Če datoteke ni, ostane podprta nastavitev prek izvoženega okolja. Ne dodajamo
odvisnosti, ne spreminjamo `.env`, primera okolja, Dockerja ali omejitev sandboxa.

Štirje novi testi uporabljajo samo začasno datoteko `synthetic-settings.txt`:
preverijo nalaganje podatkov v API prijavo, prednost pred starimi exporti,
nespreminjanje nastavitev baze, manjkajočo datoteko in varno obravnavo napake.
`pnpm test:cov` uspe: 106 testov (33 MCP), pokritost treh preverjanih MCP modulov
je 100 %. `pnpm lint` in ločena gradnja MCP sta ponovljena po popravku tipa
`parseEnv`. Običajna gradnja ostaja blokirana z dovoljenji Dockerjevega
`backend/dist/libs`. `pnpm package:deploy` je tokrat uspel; uporablja obstoječi
izhod backenda, zato to ne potrjuje sveže celotne gradnje. Prvi končni Prettier
se je ustavil ob samodejnem pnpm preverjanju namestitve; oblikovanje smo ponovili
z `--config.verify-deps-before-run=false`, brez spreminjanja odvisnosti.
Dejanska prijava z novo lokalno nastavitvijo še čaka
na uporabnikovo dopolnitev `.env` in ponovni zagon MCP.

## Uspešen dejanski prikaz z agentom (2026-12-09)

Po ponovnem zagonu MCP je agent prek priključenega strežnika `leftover` izvedel:

1. `list_households`: vrnjeno gospodinjstvo `test`, vloga agenta `OWNER`.
2. `list_food_items` z iskanjem `MCP testno živilo`: prazen seznam pred dodajanjem.
3. `add_food_item`: dodan 1 kos `MCP testno živilo`, kategorija `FRUIT`, brez roka uporabe.
4. `list_food_items` z istim iskanjem: potrjena shranjena količina 1 kos,
   prosta količina 1, rezervirana količina 0.

Vsi štirje klici so uspeli prek MCP z dejanskim backendom in računom agenta.
To ni demo s simuliranim API ali neposreden HTTP klic. Izpis klicev in odgovorov
je v pogovoru z agentom; poverilnice in JWT niso bili izpisani. Zahteva najmanj
dveh klicev orodij za agentovo nalogo je izpolnjena. Prejšnji neuspešni poskusi
ostanejo dokumentirani kot zgodovina odpravljanja težav.

## Povezave za oddajo

- Repozitorij: https://github.com/Gal5elin/leftover
- Funkcionalnost US-09: https://github.com/Gal5elin/leftover/pull/5
  (združeno, preverjeno prek GitHub MCP).
- MCP PR: nastane po uporabnikovem pushu veje `feat/application-mcp`.
