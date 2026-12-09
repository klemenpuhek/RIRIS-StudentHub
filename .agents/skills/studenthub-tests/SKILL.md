---
name: studenthub-tests
description: Uporabi pri dodajanju ali popravljanju testov Vitest in xUnit za funkcionalnosti StudentHuba.
---

# Testi StudentHub

1. Preberi sprejemne kriterije in poišči obstoječi test za sorodno funkcionalnost.
2. V `frontend/tests/` uporabi Vitest. V `backend/tests/StudentHubAPI.Tests/` uporabi xUnit. Preveri vedenje, ki ga uporabnik opazi, in pomembne robne primere.
3. Enotske teste ohrani neodvisne od produkcijske baze, omrežja in skrivnosti. Za komponento po potrebi nadomesti zunanje odvisnosti, ki ne sodijo v preizkus.
4. Najprej zaženi spremenjeno zbirko, nato lint in vse teste iz `AGENTS.md`. Zabeleži preverjene primere in morebitne omejitve.
5. Za komponentne teste, ki preverjajo klik, fokus ali dostopno ime elementa, uporabi okolje `jsdom`. Pri testih čistih funkcij uporabi privzeto okolje Vitest.
6. Preglej tudi opozorila v izpisu uspešnih testov. Pri opozorilu o `key` preveri, ali imajo elementi seznama stabilne ključe in ali testni podatki vsebujejo ustrezne identifikatorje.
