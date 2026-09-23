# Free Game UI Assets — Claude Code Plugin & CLI

Just ask your AI for "a red confirm button" or "a coin icon" and it searches the **[Free Game UI Assets](https://freegameui.net)** library (~2,100 game UI SVGs / 512px PNGs), then saves the best match straight into your project.

- **All assets are CC0 1.0** — commercial use allowed, no attribution required, free to modify
- **CLI** — [`freegameui`](https://www.npmjs.com/package/freegameui) on npm. Zero dependencies, runs via `npx` (Node.js 18.18+)
- **Skill bundled** — built-in search strategy (noun → query / kind → type / color → color) that drives the CLI, so you reliably land the asset you want

## Install (Claude Code)

```bash
# 1. Add the marketplace
claude plugin marketplace add Yu-Rin-Chi2/free-game-ui-assets-plugin

# 2. Install the plugin
claude plugin install game-ui-assets@free-game-ui-assets
```

No server to register — the skill runs the CLI with `npx -y freegameui@1`.

> **Upgrading from v1?** v1 registered a remote MCP server. v2 replaces it with the CLI + skill, so the `game-ui-assets` MCP server disappears after updating (`claude plugin update game-ui-assets@free-game-ui-assets`). Nothing else to do.

## Usage

Just ask Claude directly:

```
I need a coin icon. Save it to assets/.
Find a blue HP gauge and add it to public/ui/ as SVG.
Show me a few wooden panels.
```

The skill triggers automatically and walks through search → candidates → save.

## Use the CLI directly

```bash
npx freegameui search sword --type icon
npx freegameui search confirm --type button --color reds
npx freegameui download ic_item_sword-iron_01 --out assets/ui
npx freegameui taxonomy
```

See [cli/README.md](cli/README.md) for all commands and options.

## Use from other AI agents (Codex / Cursor / etc.)

Copy [game-ui-assets/skills/find-game-ui-assets/SKILL.md](game-ui-assets/skills/find-game-ui-assets/SKILL.md) into your agent's skills or instructions. It only needs a shell with Node.js 18.18+.

## What's included

| Type | Name | Contents |
|------|------|----------|
| CLI | [`freegameui`](cli/) | `search` / `get` / `taxonomy` / `download` (`--json` for agents) |
| Skill | `find-game-ui-assets` | Search-and-save workflow for game UI assets |

## Legacy: remote MCP server (deprecated)

The remote MCP server used by plugin v1 is still online for existing clients but is **deprecated** and will be shut down in the future. Please migrate to the CLI.

```
https://mcp.freegameui.net/mcp
```

## License

- **Assets**: CC0 1.0 Universal (public domain). Free to use, modify, and redistribute for any purpose, commercial or not.
- **This plugin / CLI**: [LICENSE](LICENSE) (CC0 1.0)
