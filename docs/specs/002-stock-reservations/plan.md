# Tehnični načrt: US-09

Status pregleda: **odobreno**. Uporabnik je 2026-12-08 potrdil izvedbo z »ajde naredi. cim bolj simpl nena kompliciraj«.
Veja: `feat/009-stock-reservations`.

## Izhodišče

Pregledani so README, US-09, podatkovni model, arhitektura, ADR 0004 in 0006,
opis wireframes ter WF-04. Obstoječi backend že sešteva zalogo in pretvarja enote
v `planned-meal/utils/stock.ts`, vendar razpoložljivost obroka računa iz celotne
zaloge. Model vsebuje vse podatke za izračun rezervacij brez migracije.

## Implementacija

1. Na backendu razširi čisto logiko zaloge za izračun potreb nepripravljenih
   obrokov, proste zaloge in razporeditev rezervacij po zapisih. Ohrani obstoječe
   računanje v tisočinkah in pretvorbe enot.
2. V modulu zaloge prek repository pridobi sestavine nepripravljenih obrokov
   samo za zahtevano gospodinjstvo. Rezervacije razporedi po celotni zalogi
   pred uporabo iskalnega filtra, da iskanje ne spremeni izračuna.
   Razširi odzive živil z `reservedQuantity` in `availableQuantity`, tudi pri
   ustvarjanju in urejanju; dokumentiraj polji v Swagger DTO.
3. V storitvi načrtovanih obrokov razpoložljivost izračunaj po odštetju potreb
   drugih nepripravljenih obrokov. Pri podvojenih sestavinah istega obroka
   razpoložljivo količino porabljaj zaporedno, da je ne uporabiš dvakrat.
   Odzive ustvarjanja in urejanja uskladi s prikazom seznama.
4. Preveri povezavo z obstoječim izračunom nakupovalnega seznama: zalogo odštej
   samo enkrat od skupnih potreb. Priprava obroka še naprej porabi dejansko
   zalogo prek obstoječe transakcije.
5. Po skillu `add-frontend-feature` razširi tipe in obstoječi prikaz zaloge
   z oznakama »Rezervirano« in »Prosto«. Za US-10 uporabi `availableQuantity`
   pri filtriranju in prenosu količine predloga v sestavine.
6. Ohrani obstoječe invalidate ključe in osveževanje po spremembah obrokov
   in zaloge. Pri menjavi gospodinjstva ne prikaži prejšnjih podatkov.

Poslovna pravila ostanejo na backendu skladno z ADR 0006. Spremembe sledijo
obstoječim modulom in TypeORM; nova arhitekturna odločitev ni potrebna.

## Preverjanje

- Vitest: brez obrokov, več obrokov, pripravljeni obroki, podvojene sestavine,
  različna gospodinjstva, pretvorbe enot, več serij, brez roka in presežna potreba.
- Testi storitev z nadomeščenimi repository: izolacija gospodinjstva, lastna
  rezervacija pri urejanju, sprostitev po izbrisu in pripravi, nespremenjen rezultat
  ob filtriranju zaloge ter usklajenost odzivov ustvarjanja/urejanja/seznama.
- Frontend Vitest: US-10 predlaga prosto količino, skrije povsem rezervirano
  živilo in ohrani pravila datumov ter izbranih sestavin.
- Ročni UI pregled uporabnika: 500 g zaloge, obrok s 300 g, drugi z 250 g;
  preveri rezervacije, primanjkljaj 50 g, urejanje, izbris, pripravo, gosta,
  menjavo gospodinjstva in ozek zaslon. Brez Playwrighta.
- Izvedi `pnpm lint`, `pnpm test:cov`, `pnpm build`, `pnpm package:deploy`.
  Zabeleži dejanske rezultate; pragov pokritosti ne znižuj.

## Dokazi in oddaja

Po izvedbi dopolni naloge, zapiši uporabo skillov, rezultate in omejitve ter
pripravi osnutek PR. AGENTS.md ali skill dopolni samo ob ugotovljeni konkretni
pomanjkljivosti in v PR pojasni razlog. Uporabnik izvede vse pushe; agent pred
pushom poda točen ukaz. Nato sledi PR v main in pregled CI ter uporabnikov UI pregled.
