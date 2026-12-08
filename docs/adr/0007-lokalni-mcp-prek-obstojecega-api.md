# Lokalni MCP strežnik prek obstoječega API-ja

## Context and Problem Statement

Agent mora poleg urejanja kode uporabljati Leftover prek najmanj treh MCP
orodij in vira. Dostop mora ohraniti obstoječo prijavo ter meje gospodinjstev.
Za nadaljevalno nalogo potrebujemo preprosto rešitev za lokalni prikaz.

## Considered Options

- Lokalni TypeScript MCP prek stdio, prijavljen kot ločen račun agenta.
- Gostovani MCP prek HTTP in dodaten API ključ na backendu.
- MCP z neposrednim dostopom do baze.

## Decision Outcome

Chosen option: "Lokalni TypeScript MCP prek stdio, prijavljen kot ločen račun
agenta", because obstoječi API že omogoča branje gospodinjstev ter branje in
pisanje zaloge in pri tem preveri JWT ter vloge. Uporabimo uradni SDK v1 1.32.2
in Zod validacijo argumentov. Poverilnice pridejo iz okolja, JWT ostane v pomnilniku.
Backend, baza in produkcijska konfiguracija se ne spreminjajo. Agent MCP zažene
iz projektne konfiguracije; ne dodajamo gostovanja ali nove vrste prijave.

### Consequences

- Good, because poslovna pravila in preverjanje gospodinjstev ostanejo v backendu.
- Good, because za prikaz zadoščajo obstoječi račun, lokalni backend in nova seja agenta.
- Good, because strežnik nima dostopa do podatkovne baze ali shranjenih skrivnosti.
- Bad, because mora uporabnik pred zagonom nastaviti okolje in imeti dosegljiv backend.
- Bad, because je strežnik lokalen in za oddaljeno uporabo potrebuje drugo transportno nastavitev.
