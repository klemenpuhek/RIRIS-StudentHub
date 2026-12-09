# Naloge za US-15 — Komentarji ob gradivih

Naloge sledijo petim kriterijem iz [specifikacije](spec.md) in preverjanjem iz [načrta](plan.md).

## 1. Dodajanje komentarja do 512 znakov

- [x] Po izrecni potrditvi dodaj naslednjo migracijo DbUp za `komentar_gradiva` s primarnim ključem, obveznima tujima ključema na gradivo in uporabnika z verižnim brisanjem, časom nastanka, omejitvama besedila iz kriterijev 1 in 5 ter indeksom `(gradivo_id, ustvarjeno_dne, id)`.
- [x] Dodaj avtenticirani `POST` na zbirko komentarjev gradiva. Uporabi sedanji dostop do kataloga in preverjanje pripadnosti gradiva predmetu kot pri prenosu. Avtorja preberi prek `AuthUserId`, preveri največ 512 Unicode kodnih točk in vrni shranjeni komentar z `201`.
- [x] Pod kartico gradiva dodaj označen vnos in oddajo prek `apiFetch`. Po uspehu počisti vnos in osveži seznam, ob napaki prikaži slovensko sporočilo.
- [x] Z xUnit preveri dolžini 512 in 513 ter štetje znakov zunaj osnovne večjezične ravnine. Z Vitest preveri uspešno oddajo in odziv na napako.
- [ ] Lokalno prek API-ja preveri trajni zapis ob `201`, zavrnitev 513 znakov z `400`, `401` brez prijave, `404` pri manjkajočem gradivu ali nepovezanem predmetu ter dostop prek drugega ID-ja istoimenskega predmeta.

## 2. Kronološki prikaz pod gradivom

- [x] Dodaj avtenticirani `GET` z istim preverjanjem dostopa. Vrni samo komentarje izbranega gradiva po `ustvarjeno_dne ASC, id ASC`, skupaj s pravico brisanja iz kriterijev 3 in 4.
- [x] Pod ustrezno kartico prikaži avtorja, besedilo in čas v vrstnem redu odgovora API-ja. Za ključ vrstice uporabi ID komentarja.
- [x] Dodaj test Vitest za vrstni red po oddaji pri izbranem gradivu.
- [ ] Z lokalno bazo preveri različne in enake čase, prazno zbirko ter ločenost komentarjev dveh gradiv.

## 3. Brisanje lastnega komentarja

- [x] Dodaj avtenticirani `DELETE` na posameznem komentarju. Po preverjanju dostopa poišči komentar po ID-ju komentarja in gradiva ter primerjaj avtorja komentarja z ID-jem prijavljenega uporabnika. Upoštevaj tudi kriterij 4. Vrni `204` po izbrisu, `404` za manjkajoči komentar ali napačno gradivo in `403` ob zavrnitvi pravice.
- [x] Gumb »Izbriši komentar« prikaži po pravici iz API-ja. Vrstico odstrani po uspešnem odgovoru, ob napaki jo ohrani in prikaži sporočilo.
- [x] Dodaj teste Vitest za prikaz gumba, klik ter stanje po uspehu in napaki.
- [ ] Lokalno preveri `204` za avtorja komentarja, ki ni avtor gradiva, in odsotnost komentarja pri naslednjem branju. Preveri `403` za avtorja gradiva brez dodelitve pri tujem komentarju ter `404` pri napačnem ID-ju gradiva.

## 4. Brisanje komentarja s strani dodeljenega moderatorja

- [x] Za tuji komentar pri izračunu pravice in pred brisanjem preveri neposredno povezavo prijavljenega uporabnika z natančnim `gradivo.predmet_id` v `moderator_predmet`. Za brisanje uporabi preverjeni par komentarja in gradiva.
- [ ] Lokalno preveri `204` za neposredno dodeljenega moderatorja tudi pri dostopu prek drugega ID-ja istoimenskega predmeta. Pri tujem komentarju preveri `403` za skrbnika brez ustrezne dodelitve, moderatorja drugega istoimenskega ali nepovezanega predmeta, navadnega študenta in moderatorja po odvzemu dodelitve. Preveri tudi ujemanje pravice v odgovoru `GET`.
- [x] Z Vitest preveri, da prikaz gumba pri tujem komentarju sledi pravici iz API-ja.

## 5. Zavrnitev praznega komentarja

- [x] Pred vstavljanjem zavrni manjkajoče besedilo, prazen niz in vnos samih belih znakov z `400` in slovenskim sporočilom. V migraciji dodaj omejitev za prazen niz in običajne bele znake.
- [x] Pri neveljavnem praznem vnosu prikaži sporočilo ob polju in prepreči pošiljanje zahteve.
- [x] Z xUnit preveri manjkajočo vrednost, prazen niz, presledke, tabulatorje in prelome vrstic. Z Vitest preveri sporočilo in odsotnost zahteve.
- [ ] Z neposredno zahtevo API preveri `400` in odsotnost zapisa.

## Skupno preverjanje

- [ ] Preveri nadgradnjo obstoječe lokalne baze in verižno brisanje komentarjev ob izbrisu gradiva.
- [x] Po smernicah `studenthub-tests` uporabi `jsdom` za komponentne teste v `frontend/tests/` in nadomesti klice API-ja. Enotske teste v `backend/tests/StudentHubAPI.Tests/` zaženi brez baze, omrežja in skrivnosti.
- [ ] Najprej zaženi ciljne teste, nato frontend lint, celotni Vitest, produkcijski build, preverjanje `dotnet format` in celotni xUnit v konfiguraciji Release po ukazih iz `AGENTS.md`. Zabeleži rezultate, opozorila in okoljske omejitve.

## Stanje preverjanj

Označene testne naloge pomenijo, da so testi napisani. Izvedba ciljnih in celotnih preverjanj je bila poskušena.

- Frontend lint, Vitest in produkcijski build so se ustavili pri zagonu pnpm 11.29.0, ker Corepack ni mogel ustvariti uporabniškega predpomnilnika. Neposredni zagoni so obstali pri dostopu do ESLint, paketu `fdir` in standardnih deklaracijah TypeScript. Za ponovitev namesti odvisnosti z `npx.cmd --yes pnpm@11.29.0 --dir frontend install --frozen-lockfile`.
- Obnovitev odvisnosti pri `dotnet format` in `dotnet test` je obstala zaradi dostopa do uporabniške konfiguracije NuGet. Z obstoječimi odvisnostmi in `--no-restore` je `dotnet format` uspel, prav tako vseh 8 ciljnih in vseh 16 testov xUnit v konfiguraciji Release. Testni izvajalnik je izpisal opozorilo o manjkajočem `VSTEST_ARTIFACTS_DIRECTORY`.
- Zagon preverjanj zunaj peskovnika je odpovedal pri vzpostavitvi procesa. `git diff --check` je uspel.
- Na lokalni bazi ostanejo odprte zgornje naloge za nadgradnjo in verižno brisanje, dostop in trajni zapis, vrstni red in osamitev, pravice avtorja in neposredno dodeljenega moderatorja ter potrditev zavrnitve praznega zapisa. Dostop do lokalnega Docker API-ja je bil zavrnjen.
