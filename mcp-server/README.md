# StudentHub MCP

Lokalni MCP strežnik uporablja uradni TypeScript SDK in transport `stdio`.
V StudentHub se prijavi z ločenim študentskim računom in kliče obstoječi API.

## Namestitev in zagon

1. Kopiraj `mcp-server/.env.example` v `mcp-server/.env`.
2. V `.env` nastavi `STUDENTHUB_API_URL`, `STUDENTHUB_EMAIL` in
   `STUDENTHUB_PASSWORD`. Za prijavo uporabi ločen študentski račun.
3. Iz korena repozitorija namesti odvisnosti, zgradi strežnik in zaženi Codex:

```powershell
npm.cmd --prefix mcp-server ci
npm.cmd --prefix mcp-server run build
npx.cmd --yes @openai/codex@0.175.0
```

Codex zažene strežnik po nastavitvi v `.codex/config.toml`.
Z `/mcp verbose` preveri, da je `studenthub` povezan.

## Orodja in vir

| Orodje | Argumenti | Namen |
| --- | --- | --- |
| `list_materials` | `courseId` | Vrne gradiva predmeta. |
| `list_comments` | `courseId`, `materialId` | Vrne komentarje izbranega gradiva. |
| `add_comment` | `courseId`, `materialId`, `text` | Objavi komentar z največ 512 znaki. Prazen vnos se zavrne. |

Vir `studenthub://model/komentarji` opisuje povezavo med predmetom,
gradivom in komentarjem ter pomen njihovih ID-jev.

## Primer uporabe z agentom

> Z `list_materials` poišči gradivo `Mcp test` pri predmetu s `courseId: 1`.
> Nato z njegovim dejanskim ID-jem prek `list_comments` preberi komentarje.

Pri preizkusu smo med tema klicema uporabili še `add_comment` za objavo
komentarja »Preizkus StudentHub MCP.« in nato potrdili, da je na seznamu.