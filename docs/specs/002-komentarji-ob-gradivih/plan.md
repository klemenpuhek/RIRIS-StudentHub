# Načrt izvedbe US-15 — Komentarji ob gradivih

Načrt pokriva pet sprejemnih kriterijev iz [specifikacije](spec.md).

## Izhodišče

- `CoursePage` prikaže gradiva iz avtenticiranega kataloga v komponentah `MaterialCard`. `MaterialHandler` združuje gradiva predmetov z enakim imenom ne glede na velikost črk. Prenos preverja isto pripadnost prek `BelongsToCourseSubjectAsync`.
- Komentarji so dostopni pri gradivih, ki jih prijavljeni uporabnik vidi v obstoječem katalogu. Za dostop uporabimo sedanjo pripadnost gradiva predmetu.
- Obstoječi `ModerationHandler.IsModeratorForCourseAsync` vključuje skrbniško pravico in dodelitve istoimenskim predmetom. API za komentarje preveri avtorstvo ali neposredno dodelitev uporabnika v `moderator_predmet` za natančen `gradivo.predmet_id`. Isto pravilo uporabi za prikaz gumba in brisanje.

## 1. Študent doda komentar do 512 znakov

- **Baza.** Po izrecni potrditvi dodamo naslednjo oštevilčeno migracijo DbUp v `backend/StudentHubAPI/Data/Scripts/`. Tabela `komentar_gradiva` vsebuje primarni ključ, obvezna tuja ključa `gradivo_id` in `uporabnik_id` z `ON DELETE CASCADE`, obvezno besedilo in čas nastanka `TIMESTAMPTZ DEFAULT NOW()`. Dodamo omejitev dolžine in indeks `(gradivo_id, ustvarjeno_dne, id)`. Tabela je sprva prazna.
- **API.** V obstoječo avtenticirano skupino dodamo `POST /api/courses/{courseId}/materials/{materialId}/comments`. Preverimo obstoj gradiva in pripadnost predmetu enako kot pri prenosu. Avtorja določimo iz prijave prek `AuthUserId`. Strežnik preveri največ 512 Unicode kodnih točk, skladno s PostgreSQL `char_length`. Obdelovalnik z Dapperjem shrani komentar in vrne `201` z ID-jem, besedilom, avtorjem in časom.
- **Vmesnik.** Pod gradivom dodamo obrazec z označenim vnosom in slovenskim sporočilom ob napaki. Zahteva gre prek `apiFetch`. Po uspehu se vnos počisti in komentar prikaže pri pravem gradivu.
- **Preverjanje.** xUnit pokrije mejo 512 in 513 ter besedilo z znaki zunaj osnovne večjezične ravnine. Vitest preveri uspešno oddajo in odziv na napako. Lokalno prek API-ja preverimo trajni zapis, `400` pri 513 znakih, `401` brez prijave in `404` pri manjkajočem gradivu ali nepovezanem predmetu. Preverimo še dostop prek drugega ID-ja istoimenskega predmeta.

## 2. Komentarji se prikažejo kronološko pod gradivom

- **API in baza.** `GET` na isti zbirki uporabi enako preverjanje dostopa in vrne komentarje samo za izbrano gradivo po `ustvarjeno_dne ASC, id ASC`. ID zagotovi stabilen vrstni red pri enakem času. Odgovor vsebuje tudi strežniško izračunano pravico brisanja za vsak komentar.
- **Vmesnik.** V razdelku pod posamezno kartico prikažemo avtorja, besedilo kot navadno besedilo in čas. Po dodajanju osvežimo seznam tega gradiva, da ohranimo vrstni red API-ja.
- **Preverjanje.** Na lokalni bazi pripravimo komentarje z različnimi in enakimi časi ter komentar drugega gradiva. Preverimo vrstni red odgovora, osamitev po gradivu in prazen seznam. Vitest preveri vrstni red prikaza pod ustrezno kartico tudi po oddaji.

## 3. Avtor izbriše lastni komentar

- **API.** Na isti zbirki dodamo `DELETE /{commentId}`. Po preverjanju dostopa do gradiva poiščemo komentar po ID-ju komentarja in gradiva. Avtorstvo preverimo z ID-jem prijavljenega uporabnika. Po uspešnem brisanju vrnemo `204`, pri manjkajočem komentarju ali napačnem gradivu `404`, pri neupravičenem uporabniku `403`.
- **Vmesnik.** Gumb z dostopnim imenom »Izbriši komentar« prikažemo po pravici iz API-ja. Vrstico odstranimo po potrjenem uspehu. Ob napaki jo ohranimo in prikažemo sporočilo.
- **Preverjanje.** Avtor komentarja, ki ni avtor gradiva, dobi `204` in po ponovnem branju komentar izgine. Avtor gradiva brez moderatorske pravice pri tujem komentarju dobi `403`. Z napačnim ID-jem gradiva dobimo `404`. Vitest preveri prikaz gumba, klik ter stanje po uspehu in napaki.

## 4. Dodeljeni moderator izbriše kateri koli komentar pri predmetu

- **API.** Pri tujem komentarju preverimo zapis v `moderator_predmet`, ki povezuje prijavljenega uporabnika z natančnim `gradivo.predmet_id`, tudi če zahteva pride prek drugega ID-ja istoimenskega predmeta. Brisanje omejimo na preverjeni par komentarja in gradiva. Isto pravilo uporabimo pri izračunu pravice za prikaz gumba.
- **Vmesnik.** Moderator uporabi isti gumb za brisanje kot avtor, tudi pri komentarjih drugih študentov.
- **Preverjanje.** Pri tujem komentarju z lokalno bazo preverimo `204` za moderatorja, dodeljenega predmetu gradiva, tudi ob dostopu prek drugega ID-ja istoimenskega predmeta. Preverimo `403` za skrbnika brez te dodelitve, moderatorja, dodeljenega samo drugemu istoimenskemu ali nepovezanemu predmetu, in navadnega študenta. Po odvzemu dodelitve mora naslednja zahteva vrniti `403`. Pri vseh vlogah preverimo tudi pravico v odgovoru `GET`. Vitest preveri, da prikaz gumba pri tujem komentarju sledi pravici iz API-ja.

## 5. Sistem zavrne prazen komentar

- **API in baza.** Manjkajoče besedilo, prazen niz in vnos, ki vsebuje samo bele znake, zavrnemo z `400` in slovenskim sporočilom pred vstavljanjem. V migraciji dodamo še omejitev za prazen niz in običajne bele znake.
- **Vmesnik.** Prazen ali bel vnos ne sproži zahteve. Ob neveljavni oddaji prikažemo sporočilo ob polju.
- **Preverjanje.** Po vzoru `AuthValidationTests` z xUnit teorijo preverimo manjkajočo vrednost, prazen niz, presledke, tabulatorje in prelome vrstic. Vitest preveri sporočilo in odsotnost zahteve. Z neposredno zahtevo API preverimo `400` in odsotnost zapisa.

## Zaporedje preverjanja izvedbe

Komponentne teste dodamo v `frontend/tests/` z okoljem `jsdom` po vzoru `AcademicTree.test.tsx` in nadomestimo klice API-ja. Enotske teste dodamo v `backend/tests/StudentHubAPI.Tests/` brez baze, omrežja ali skrivnosti. Preverjanje SQL, dodelitev in celotnega toka izvedemo ločeno na lokalni testni bazi. Po potrditvi in izvedbi migracije preverimo nadgradnjo obstoječe baze ter verižno brisanje komentarjev ob izbrisu gradiva.

Najprej zaženemo ciljne teste Vitest in xUnit. Nato izvedemo frontend lint, celotni Vitest, produkcijski build, `dotnet format --verify-no-changes --severity warn` in celotni xUnit v konfiguraciji Release po ukazih iz `AGENTS.md`. Pregledamo tudi opozorila pri uspešnih testih in zabeležimo rezultate.
