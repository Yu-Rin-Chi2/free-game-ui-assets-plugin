---
name: find-game-ui-assets
description: Use when the user wants game UI assets (icons, buttons, panels, gauges, decorations, gradations, etc. as SVG/PNG) and wants them found and saved into their project. Triggers on requests like "I need a confirm button", "add a coin icon", "find a blue HP gauge". All assets are CC0 (commercial use OK, no attribution required).
allowed-tools: Bash(npx -y freegameui@1:*)
---

# Find Game UI Assets

Search the Free Game UI Assets library (~2,100 game UI SVGs / 512px PNGs) for assets matching the user's request and save them into their project. **All assets are CC0 1.0** (public domain — commercial use allowed, no attribution required, free to modify).

Use the `freegameui` CLI (npm, zero dependencies, Node.js 18.18+). Always run it via `npx -y freegameui@1` and pass `--json` so the output is machine-readable:

| Command | Purpose |
|---------|---------|
| `npx -y freegameui@1 search [query] --type <t> --color <g> --category <c> --limit <n> --json` | Search assets (primary command) |
| `npx -y freegameui@1 get <name> --json` | Full metadata for one asset |
| `npx -y freegameui@1 taxonomy [--type <t>] --json` | List asset types and categories (to discover search axes) |
| `npx -y freegameui@1 download <name...> --out <dir> [--format svg\|png\|both] --json` | Save files into the project |

Exit codes: `0` ok / `1` no results or not found / `2` usage error / `3` network or API error.

## Workflow

### 1. Turn the request into a search query

Tags are **English only**. Translate the user's request (any language) into English keywords and **split it into three parts**. This is the most important step.

- `query` … **the subject noun only** (e.g. `sword`, `coin`, `heart`, `confirm`, `shield`)
- `--type` … the kind (`icon` / `button` / `panel` / `decoration` / `noise` / `shape` / `gauge` / `gradation`)
- `--color` … color group (`reds` / `yellows` / `greens` / `cyans` / `blues` / `purples` / `mono`; button/panel/gauge only)

**Important**: Do NOT put kind words (`icon`, `button`) or color names into `query`. Those strings rarely appear in tags, so an AND match easily returns zero results.

| User request | Command |
|--------------|---------|
| "a sword icon" | `npx -y freegameui@1 search sword --type icon --json` |
| "a red confirm button" | `npx -y freegameui@1 search confirm --type button --color reds --json` |
| "a blue HP gauge" | `npx -y freegameui@1 search hp --type gauge --color blues --json` |
| "a wooden panel" | `npx -y freegameui@1 search wood --type panel --json` |

When the type or category is unclear, run `taxonomy --json` first to see the available types and categories.

### 2. Present candidates

Show the matched candidates (`name` / `tags` / `svg_url` / `png_url`) to the user concisely and confirm which to save. If there are zero results (exit code 1), retry with different keywords (synonyms or broader terms), or drop `query` and search with just `--type` + `--color`.

### 3. Save

Confirm the destination with the user (if unspecified, suggest a sensible location such as `assets/` or `public/`), then save with one command — the CLI writes the files itself, so do not fetch or write SVG source yourself:

```bash
npx -y freegameui@1 download ic_item_sword-iron_01 btn_circle_cyber-red_01 --out assets/ui --json
```

- Default format is SVG. Use `--format png` for the 512px PNG, or `--format both` for both.
- **Noise textures are PNG-only** — `download` falls back to PNG for them automatically.
- Existing files are **not overwritten** (reported under `skipped`). Only add `--force` after the user confirms overwriting.
- Report the saved paths from the `saved` array, and any `skipped` / `errors` entries.

### 4. Mention the license

All assets are **CC0 1.0**, so no attribution is required — but after saving, briefly tell the user "these assets are CC0 (commercial use OK, no attribution needed)." There is no credit obligation.

## Fallback (when Node.js / npx is unavailable)

Call the public REST API / CDN directly (no auth, CC0). `/assets` accepts the same `q` / `type` / `category` / `color` / `limit` parameters as the CLI:

```bash
# search
curl -s "https://api.freegameui.net/assets?q=sword&type=icon&limit=10"
# save the raw SVG (svg_url)
curl -s -L -o sword.svg "https://cdn.freegameui.net/svg/icons/item/ic_item_sword-iron_01.svg"
# save the 512px PNG (png_url) — required for noise, which is PNG-only (svg_url is null)
curl -s -L -o ns_fractal_cloud_01.png "https://cdn.freegameui.net/png/512/noises/fractal/ns_fractal_cloud_01.png"
```

Each response item includes `svg_url` / `png_url` / `license`. Note: **noise assets have `svg_url: null`** — save them from `png_url`.
