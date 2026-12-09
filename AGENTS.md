# Navodila za delo s StudentHubom

## Razvojno okolje

Uporabi Node.js 24, pnpm 11.29.0, .NET SDK 10 in Docker Compose. Naslednje ukaze zaženi iz korena repozitorija. Na Windowsu lahko namesto nameščenega `pnpm` uporabiš `npx.cmd --yes pnpm@11.29.0`.

### Namestitev

```sh
pnpm --dir frontend install --frozen-lockfile
dotnet restore backend/tests/StudentHubAPI.Tests/StudentHubAPI.Tests.csproj
```

### Lokalni zagon

1. Zaženi lokalni PostgreSQL z `docker compose up -d`.
2. Uporabnik pripravi lokalni `backend/StudentHubAPI/appsettings.json` iz predloge `appsettings.json.example`. Za preizkus PDF-jev potrebuje konfiguriran Supabase Storage.
3. V ločenih terminalih zaženi API in frontend:

```sh
dotnet run --project backend/StudentHubAPI/StudentHubAPI.csproj
pnpm --dir frontend dev
```

API privzeto posluša na `http://localhost:5024`, frontend pa na `http://localhost:5173`. Lokalni Vite proxy preusmerja `/api` in `/hubs` na API.

### Preverjanje pred oddajo

Pred oddajo sam poženi lint in teste obeh delov. Preveri tudi produkcijski build frontenda. Če ukaz zaradi okolja pade, navedi ukaz in razlog v povzetku.

```sh
pnpm --dir frontend lint
pnpm --dir frontend exec vitest run
pnpm --dir frontend build
dotnet format backend/StudentHubAPI/StudentHubAPI.csproj --verify-no-changes --severity warn
dotnet test backend/tests/StudentHubAPI.Tests/StudentHubAPI.Tests.csproj -c Release
```

Enotski testi ne potrebujejo zagnanega API-ja, baze ali Supabase. Na Windowsu uporabi konfiguracijo Release za teste, kadar teče lokalni Debug API.

## Struktura in dokumentacija

- `frontend/src/` vsebuje React in TypeScript. Pogledi so v `pages`, komponente v `components`, stanje in klici API-ja v `stores`, skupne funkcije v `lib`. Testi Vitest so v `frontend/tests/`.
- `backend/StudentHubAPI/` vsebuje ASP.NET Core Minimal API, obdelovalnike, modele, storitve in migracije. Testi xUnit so v `backend/tests/StudentHubAPI.Tests/`.
- Pred spremembo uporabniškega toka preberi `docs/05-uporabniske-zgodbe.md` in ustrezno specifikacijo v `docs/specs/`, če obstaja.
- Pred posegom v arhitekturo preberi `docs/04-arhitektura-in-tehnoloski-sklad.md` in ustrezni zapis v `docs/adr/`. Za podatkovni model uporabi `docs/03-podatkovni-model.md`.

## Konvencije

- Sledi slogu sosednje kode. React komponente poimenuj v PascalCase, funkcije in spremenljivke v TypeScriptu v camelCase. V C# uporabi PascalCase za tipe in javne člane.
- Za frontend zahteve uporabi obstoječi `apiFetch`, za SignalR URL pa `apiUrl`. Ohrani obstoječa sporočila v slovenščini.
- Ohrani razdelitev API-ja na končne točke, obdelovalnike in podatkovni sloj. Test postavi v zbirko za ustrezen del projekta.
- Delaj na namenski veji in pošlji spremembe v `main` prek PR-ja. V opisu PR-ja zapiši izvedena preverjanja.
- Pred začetkom preveri trenutno vejo. Če je uporabnik za nalogo že pripravil namensko vejo, nadaljuj na njej.
- Če peskovnik prepreči namestitev odvisnosti, navedi ukaz, ki ga mora uporabnik izvesti lokalno. Ko je namestitev končana, preveri spremembe v `package.json` in `pnpm-lock.yaml` ter ponovi preverjanja.

## Varnostne omejitve

- Za kontekst uporabljaj primere konfiguracije. Ne odpiraj, spreminjaj ali izpisuj lokalnih datotek `.env*`, dejanskega `appsettings.json`, zasebnih ključev, žetonov ali gesel.
- Pred spreminjanjem SQL migracij, `.github/workflows/`, konfiguracije namestitve ali okolij zahtevaj izrecno potrditev uporabnika.
- Ne izvajaj `rm -rf`, `git reset --hard`, `git clean -fd` ali `git push --force`. Ohrani uporabnikove lokalne spremembe.
