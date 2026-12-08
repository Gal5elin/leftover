# Lokalni MCP strežnik za uporabo aplikacije Leftover

Kodirni agent lahko prek novega strežnika v `mcp-server/` uporablja obstoječi
backend API. Dodana so tri orodja z opisi in Zod validacijo: pregled gospodinjstev,
pregled zaloge in dodajanje živila. Vir `leftover://data-model` pojasni podatkovni
model, enote in dostop.

Strežnik uporablja uradni TypeScript SDK in lokalni stdio. Prijavi se z ločenim
računom agenta prek obstoječega `auth/login`; poverilnice bere iz okolja in JWT
hrani samo v pomnilniku. Backend in baza ostaneta nespremenjena. Projektna
konfiguracija Codexa vsebuje ukaz ter imena okoljskih spremenljivk brez skrivnosti.

README vsebuje zagon, nastavitve računa, agentov primer s tremi klici in
ponovljiv MCP odjemalec. AGENTS.md izrecno zahteva pravi ciljni repozitorij forka
in ločuje sintetične teste od dokaza uporabe s pravim API.

## Preverjanje

- `pnpm lint` in `pnpm test:cov`: uspešno, 99 testov (26 novih MCP).
- MCP modula dosegata 100 % pokritost; obstoječi pragovi ostanejo.
- MCP in frontend gradnja uspeta; backend se prevede v začasni izhod.
- Običajni `pnpm build` blokirajo dovoljenja Dockerjeve `backend/dist/libs`.
- `pnpm package:deploy` blokira gostiteljski `spawnSync git EPERM`.
- Prava stdio inicializacija in seznam orodij sta preverjena s sintetičnimi podatki.
- Dejanski prikaz z računom agenta in najmanj dvema API klicema še čaka.
- Preverjanje s projektnim Node 24 in oddaljeni CI še čakata.

Podrobnosti in status dokazov: `docs/specs/003-application-mcp/tasks.md`.
