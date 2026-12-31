# Words Editor

A standalone, local-only tool (separate from the Lang Cards app) for managing the
word data under `src/assets/words/<lang-pair>/*.json`.

The UI is a **Preact** SPA running on the project's existing **Vite** dev server,
backed by a small Node HTTP server ([server.js](server.js)) that reads/writes the
JSON files directly and keeps each folder's `topics.json` in sync automatically.

## Run

```bash
npm run editor
```

A single launcher ([dev.js](dev.js)) starts both processes with `concurrently`:

- **UI** — Vite dev server (HMR) at http://localhost:4317
- **API** — Node server at http://127.0.0.1:4318, for this computer only (Vite proxies `/api` to it)

Open http://localhost:4317. Press `q` then Enter to stop both.

## Features

- List language-pair folders and create new ones (e.g. `ru-de`).
- Browse the `*.json` files in a pair (excluding `topics.json`).
- Add, edit, save and delete word files.
- Per-word `word` + `gender` (`M` / `F` / `N` / `P`) editing for each language; gender only
  for languages listed in `genders` of `settings.json`.
- Edit the `title` in each language and choose the `group`, under which the app lists the set.
- Mark a set of phrases: the app does not mix them with single words.
- Per-language copy/paste icons (next to each title) to move a word list to/from
  the clipboard in a spreadsheet-friendly format (Google Sheets, Excel):
  `↦` copy as row · `↧` copy as column · `↤` paste from row · `↥` paste from column. Pasted words keep their genders; for
  corrected ones the editor asks to check them.
- `topics.json` is regenerated automatically on every save / create / delete.

## Structure

| Path | Purpose |
| --- | --- |
| `dev.js` | Launcher — runs the API + Vite UI together via `concurrently` |
| `server.js` | REST API over the word files |
| `vite.config.js` | Vite/Preact config (port 4317, `/api` proxy → 4318) |
| `index.html` | Vite entry |
| `src/` | Preact app (`App.jsx`, `api.js`, `components/`) |

## File format

```json
{
  "langs": ["ru", "sk"],
  "title": { "ru": "Животные", "sk": "Zvieratá" },
  "group": "words-a1",
  "words": [
    { "ru": { "word": "собака", "gender": "F" }, "sk": { "word": "pes", "gender": "M" } }
  ]
}
```

A set of phrases also has `"phrases": true` after `group`. A set of words does not have the field.
