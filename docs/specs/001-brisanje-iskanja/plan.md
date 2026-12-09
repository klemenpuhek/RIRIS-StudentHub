# Tehnični načrt za brisanje iskanja v katalogu

## Izhodišče

US-02 opisuje iskanje in brskanje po študijski strukturi, US-01 pa izbor aktivnih predmetov. Katalog uporablja `AcademicTree` v načinu `browse`, profil pa v načinu `select` s predizbranimi ID-ji in povratnim klicem za posodobitev osnutka. Komponenta hrani stanje iskanja lokalno. `searchCourses` v `academicStore` vrne rezultate prek obstoječega API-ja brez spreminjanja skupnega stanja nalaganja.

## Ponastavitev in sočasne zahteve

1. Ob iskalno polje v `AcademicTree` dodaj nativni gumb `type="button"` z dostopnim imenom »Počisti iskanje«. Prikaži ga samo v načinu `browse`, kadar ima polje vrednost, tudi pri enem ali dveh znakih ali samih presledkih. Pri ikoni poskrbi, da je za bralnik zaslona dekorativna, v polju pa rezerviraj prostor za gumb.
2. Ob aktivaciji takoj razveljavi čakajoče iskanje, izprazni vnos in rezultate ter izklopi lokalni indikator iskanja. Za vrnitev na `faculty` uporabi obstoječo ponastavitev poti v `navigateTo('faculty')`, ki pobriše izbrano fakulteto, smer, letnik in semester. Iz seznama že naloženih fakultet se katalog izriše takoj. Nato prek reference vrni fokus v isto iskalno polje.
3. Vsaki spremembi vnosa ali navigaciji, ki ga izprazni, dodeli novo zaporedno številko v referenci. Številko spremeni že v obdelovalniku dogodka. Iskalni učinek naj zajame trenutno številko, preveri veljavnost pred klicem API-ja in po prejetem odgovoru ter posodobi rezultate in indikator nalaganja samo za veljavno iskanje. Ob čiščenju učinka prekliči časovnik in označi njegov cikel kot neveljaven tudi ob odstranitvi komponente. Tako niti pozen odgovor niti zaključek stare zahteve ne posežeta v trenutni prikaz, tudi ob ponovnem vnosu istega izraza.
4. V katalogu naj iskalni učinek sprožata poizvedba in funkcija `searchCourses`. Prehod na korak `search` naj ne sproži druge zahteve za isti vnos. Ohrani 400 ms zakasnitve in prag treh znakov po obrezovanju presledkov. Ko uporabnik v katalogu skrajša poizvedbo pod prag v iskalnem pogledu, skrij rezultate in se vrni na fakultete. Profil obdrži svoj dosedanji iskalni tok, vključno z ročnim brisanjem vnosa. Izbor predmetov in shranjevanje osnutka v profilu še naprej uporabljata `preselectedCourseIds` in `onSelectionChange`.

## Preverjanje sprejemnih kriterijev

V `frontend/tests/` dodaj komponentne teste Vitest. Obstoječi `scheduleUtils.test.ts` kaže slog zbirke, komponentnih testov za katalog ali profil pa še ni. Za preverjanje fokusa in dostopnega imena uporabi okolje DOM za to zbirko, na primer `jsdom` kot razvojno odvisnost. Komponento izriši z usmerjevalnikom v pomnilniku in nadomesti akademski store s testnimi podatki in nadzorovanimi obljubami. Za zakasnitev uporabi lažne časovnike. Testi naj tečejo brez omrežja, baze in skrivnosti.

| Primer | Pričakovano vedenje |
| --- | --- |
| Prazen vnos, nato en znak ali samo presledki | Pri praznem vnosu gumba ni. Ob besedilu ga najdemo po vlogi gumba in imenu »Počisti iskanje«. Zahteva se pod pragom ne pošlje. |
| Brisanje po prikazu rezultatov iz globlje ravni kataloga | Po kliku je vnos prazen, rezultati in prejšnja navigacijska pot izginejo, vidne so fakultete, gumb izgine, fokus pa je v iskalnem polju. |
| Brisanje pred iztekom 400 ms | Fakultete so takoj vidne. Po premiku ure čez zakasnitev se zahteva ne pošlje. |
| Brisanje med zahtevo | Nalaganje iskanja izgine takoj. Pozna razrešitev s predmetom ali praznim seznamom ne spremeni prikaza fakultet. |
| Stara in nova zahteva | Stari odgovor, ki prispe med nalaganjem novega, ne izklopi indikatorja. Če prispe po novem odgovoru, ne prepiše prikazanih rezultatov. Ponovitev istega izraza po brisanju šteje kot nova zahteva. |
| Obstoječe iskanje v katalogu | Po treh znakih in izteku zakasnitve se pošlje ena zahteva. Preveri zadetek, prehod na stran predmeta in obstoječe sporočilo ob praznem rezultatu. |
| Izbor v profilu | Gumba za brisanje ni. Predizbrani predmet ostane označen med iskanjem in brskanjem. Dodajanje in odstranjevanje posredujeta pričakovane ID-je v osnutek. |

Po izvedbi najprej zaženi novo zbirko z `pnpm --dir frontend exec vitest run tests/AcademicTree.test.tsx`. Nato izvedi projektna preverjanja in zabeleži rezultate ter morebitne omejitve v opisu PR-ja.

```sh
pnpm --dir frontend lint
pnpm --dir frontend exec vitest run
pnpm --dir frontend build
dotnet format backend/StudentHubAPI/StudentHubAPI.csproj --verify-no-changes --severity warn
dotnet test backend/tests/StudentHubAPI.Tests/StudentHubAPI.Tests.csproj -c Release
```
