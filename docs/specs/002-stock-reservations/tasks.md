# Naloge: US-09

- [x] Pregled dokumentacije in obstoječe implementacije.
- [x] Ločena veja `feat/009-stock-reservations`.
- [x] Osnutek specifikacije in tehničnega načrta.
- [x] Uporabnikov pregled zgodbe, specifikacije in načrta.
- [x] Backend izračun rezervacij, odzivi API in testi.
- [x] Razpoložljivost sestavin obrokov in preverjanje nakupovalnega seznama.
- [x] Prikaz rezervacij v zalogi in prilagoditev predlogov US-10.
- [x] Testi in vsa štiri zahtevana preverjanja.
- [x] Dokazi poteka in osnutek PR opisa.
- [ ] Uporabnikov ročni UI pregled.
- [ ] Uporabnikov push, PR in preverjanje oddaljenega CI.
- [ ] Osebni pregled PR in povezava za oddajo.

## Rezultati 2026-12-08

- `pnpm lint`: uspešno, brez opozoril po popravku razširjanja odziva DTO.
- `pnpm test:cov`: uspešno; 32 backend in 41 frontend testov, skupaj 73 (9 novih).
- Backend preverjani moduli: 98,96 % vrstic/stavkov, 100 % funkcij, 96,22 % vej.
- Frontend preverjani moduli: 100 % vrstic/stavkov/funkcij, 95,45 % vej.
- `pnpm build`: uspešno po odpravi TypeScript napake pri opcijskih sestavinah.
  Stara mapa `backend/dist` v lasti `nobody` je ohranjena kot ignorirani `backend/build`.
- `pnpm package:deploy`: izvedeno, neuspešno zaradi `spawnSync git EPERM`
  v gostiteljskem okolju tudi pri odobrenem zagonu; produkcijska namestitev ni bila izvedena.
- Orodja okolja: Node.js 26.13.1; projekt pripenja pnpm 11.9.0. Node 24 preverjanje še čaka.
- Testi uporabljajo nadomeščene repository; ne dokazujejo izvajanja HTTP guardov
  ali poizvedb v pravi bazi. Ročni UI pregled še ni izveden.
- AGENTS.md in skilla sta zadostovala; novih pravil nismo dodajali.

## Ročni pregled

1. Dodaj 500 g riža in načrtuj obrok s 300 g. V zalogi razširi riž:
   rezervirano 300 g, prosto 200 g.
2. Dodaj drugi obrok z 250 g: preveri primanjkljaj 50 g in eno postavko
   nakupovalnega seznama s 50 g. Zaloga prikazuje prosto 0 g.
3. Izbriši drugi obrok: prosto je ponovno 200 g. Prvi obrok označi kot pripravljen:
   ostane 200 g zaloge, rezervirano 0 g.
4. Preveri urejanje količin obroka, več serij, predloge pred iztekom roka,
   gosta, drugo gospodinjstvo in ozek zaslon.
