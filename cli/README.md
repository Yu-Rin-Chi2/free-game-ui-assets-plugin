# freegameui

Search and download **CC0 game UI assets** (~2,100 SVGs / 512px PNGs — icons, buttons, panels, gauges, decorations, gradations, noise textures) from [Free Game UI Assets](https://freegameui.net), straight from your terminal or AI agent.

- **All assets are CC0 1.0** — commercial use OK, no attribution required
- **Zero dependencies**, Node.js 18.18+
- **Agent-friendly** — `--json` output and stable exit codes

## Quick start

```bash
# search: subject noun in English + kind / color as options
npx freegameui search sword --type icon
npx freegameui search confirm --type button --color reds

# save into your project (noise textures are PNG-only and fall back to PNG automatically)
npx freegameui download ic_item_sword-iron_01 --out assets/ui
npx freegameui download ic_item_sword-iron_01 --out assets/ui --format both

# discover types / categories
npx freegameui taxonomy
npx freegameui taxonomy --type button

# full metadata (svg_url, png_url, nine_slice, meta)
npx freegameui get ic_item_sword-iron_01
```

## Commands

| Command | Description |
|---------|-------------|
| `search [query] [--type] [--category] [--color] [--limit]` | Search assets (limit 1-50, default 12) |
| `get <name>` | Full metadata for one asset |
| `taxonomy [--type]` | Asset types and categories with counts |
| `download <name...> [--out] [--format svg\|png\|both] [--force]` | Save files; existing files are skipped unless `--force` |

- `--type`: `icon` / `button` / `panel` / `decoration` / `noise` / `shape` / `gauge` / `gradation`
- `--color`: `reds` / `yellows` / `greens` / `cyans` / `blues` / `purples` / `mono` (button / panel / gauge only)
- `--json`: machine-readable output
- `--api <url>` or `FREEGAMEUI_API`: override the API base (default `https://api.freegameui.net`)

**Search tip:** put only the subject noun in the query. Kind and color words rarely appear in tags, so `search "red button"` returns nothing while `search --type button --color reds` works.

Exit codes: `0` ok / `1` no results or not found / `2` usage error / `3` network or API error.

## Use with AI agents

For Claude Code, install the plugin — it bundles a skill that drives this CLI:

```bash
claude plugin marketplace add Yu-Rin-Chi2/free-game-ui-assets-plugin
claude plugin install game-ui-assets@free-game-ui-assets
```

For other agents, see the [skill file](https://github.com/Yu-Rin-Chi2/free-game-ui-assets-plugin/blob/main/game-ui-assets/skills/find-game-ui-assets/SKILL.md) and copy it into your agent's instructions.

## License

CC0 1.0 Universal — both the assets and this CLI.
