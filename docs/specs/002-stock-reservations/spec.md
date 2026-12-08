# US-09: Rezervacija živil za načrtovane obroke

Status: implementirano po uporabnikovi potrditvi 2026-12-08; ročni UI pregled še čaka.
Vir: [US-09](../../05-uporabniske-zgodbe.md#us-09).

Kot član gospodinjstva želim videti količine živil, namenjene načrtovanim
obrokom, da lahko pri novih obrokih upoštevam samo prosto zalogo.

## Sprejemni kriteriji

1. Pri živilu v zalogi sta prikazani rezervirana in prosta količina v njegovi enoti.
2. Rezervacije izhajajo iz vseh nepripravljenih obrokov trenutnega gospodinjstva.
   Pripravljeni obroki in obroki drugih gospodinjstev ne rezervirajo zaloge.
3. Priprava ali izbris obroka sprosti njegovo rezervacijo. Urejanje sestavin jo preračuna.
4. Razpoložljivost sestavin obroka upošteva rezervacije drugih nepripravljenih
   obrokov; lastne sestavine istega obroka se upoštevajo skupaj.
5. Predlogi US-10 ponudijo samo prosto količino. Povsem rezervirano živilo ni predlagano.
6. Obrok s pomanjkanjem je še vedno mogoče načrtovati; nakupovalni seznam vsebuje
   skupno manjkajočo količino brez podvajanja rezervacij.
7. Gost lahko vidi rezervacije, spremembe obrokov pa ostanejo omejene na člane in lastnike.

## Predlagane odločitve za pregled

- Imena se ujemajo brez okoliških presledkov in ne glede na velikost črk;
  enoti g/kg in ml/l se pretvarjata po obstoječih pravilih. Kos in porcija sta ločena.
- Pri več zapisih istega živila se rezervacije razporedijo najprej na zapis
  z najzgodnejšim rokom, nato na zapise brez roka; izenačenje razreši ID.
- Skupna potreba je vsota vseh nepripravljenih obrokov. Dejanska rezervacija
  posameznega zapisa je omejena na njegovo zalogo; prosta količina ni negativna.
  Presežna potreba ostane primanjkljaj na nakupovalnem seznamu.
- Primer: 500 g zaloge in obrok s 300 g pomenita 300 g rezervirano in 200 g
  prosto. Nov obrok z 250 g ima 50 g primanjkljaja.
- Rezervacija je informacija za načrtovanje, ne prepoved ročnega urejanja zaloge.
  Po spremembi zaloge se ponovno izračuna.

## Izven obsega

Nova tabela rezervacij, migracije, minimalna zaloga, zavržena hrana, MCP strežnik,
spremembe CI/CD in namestitve.
