# Naloge za brisanje iskanja v katalogu

- [x] Dopolni načrt z omejitvijo gumba na katalog in ohranitvijo iskanja v profilu.
- [x] Dodaj gumb, ponastavitev poti na fakultete in vrnitev fokusa.
- [x] V katalogu prepreči podvojene zahteve in spremembe prikaza zaradi poznih odgovorov.
- [x] Napiši teste Vitest za katalog, zakasnele odgovore in izbor v profilu.
- [x] Dodaj `jsdom` med razvojne odvisnosti in posodobi zaklepno datoteko.
- [x] Dodaj stabilne React ključe karticam fakultet, smeri, letnikov in semestrov.
- [ ] Ponovno zaženi komponentne teste po popravku ključev.
- [ ] Izvedi frontend lint, celoten Vitest in produkcijski build.
- [x] Izvedi preverjanje oblikovanja in teste .NET.

Preverjanje oblikovanja in vseh 8 testov .NET je uspelo z `--no-restore` in nameščenim SDK 11.0.100. Obnovitev paketov je zavrnil dostop do uporabniške konfiguracije NuGet.

Uporabnik je po težavi z dostopom do registra npm ročno namestil `jsdom` in posodobil zaklepno datoteko. Playwright MCP je že uspešno preveril prikaz prijavnega obrazca na javni strani.

Po popravku ključev je bil dostop Corepacka do registra zavrnjen, zagon zunaj peskovnika pa je odpovedal pri inicializaciji ukaznega pomočnika. Pri neposrednem zagonu lokalnih orodij ESLint ni mogel odpreti svoje datoteke, Vitest ni našel modula `fdir`, produkcijski build pa se je ustavil pri manjkajočih standardnih deklaracijah TypeScript.
