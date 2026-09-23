# Free Game UI Assets — Agent Skill & CLI

Just ask your AI for "a red confirm button" or "a coin icon" and it searches the **[Free Game UI Assets](https://freegameui.net)** library (~2,100 game UI SVGs / 512px PNGs), then saves the best match straight into your project. Works with Claude Code, Codex, Cursor, Gemini CLI and other agents.

- **All assets are CC0 1.0** — commercial use allowed, no attribution required, free to modify
- **CLI** — [`freegameui`](https://www.npmjs.com/package/freegameui) on npm. Zero dependencies, runs via `npx` (Node.js 18.18+)
- **Skill** — built-in search strategy (noun → query / kind → type / color → color) that drives the CLI, so you reliably land the asset you want

## Setup

### Easiest: paste this prompt into your AI agent

```
Set up "Free Game UI Assets" (a CC0 library of ~2,100 game UI SVGs/PNGs) so it can be used in this project.

1. Check that Node.js 18.18+ is available.
2. Install the skill that finds and saves assets with:
   npx skills add Yu-Rin-Chi2/free-game-ui-assets-plugin -y
3. Check that `npx -y freegameui@1 --version` works.
4. When done, tell me whether a restart is needed to activate it, and give me an example prompt to try (e.g. "Save a coin icon to assets/").
```

### Or run it yourself

```bash
npx skills add Yu-Rin-Chi2/free-game-ui-assets-plugin
```

This uses the [Skills CLI](https://skills.sh) and installs the skill into your project for every supported agent (add `-g` to install it for all projects).

Alternatives:

- **Claude Code plugin**: `claude plugin marketplace add Yu-Rin-Chi2/free-game-ui-assets-plugin` then `claude plugin install game-ui-assets@free-game-ui-assets`
- **Manual**: copy [game-ui-assets/skills/find-game-ui-assets/SKILL.md](game-ui-assets/skills/find-game-ui-assets/SKILL.md) into your agent's skills folder or instructions file (e.g. `AGENTS.md`)

## Usage

Just ask your agent:

```
I need a coin icon. Save it to assets/.
Find a blue HP gauge and add it to public/ui/ as SVG.
Show me a few wooden panels.
```

The skill triggers automatically and walks through search → candidates → save.

## Use the CLI directly

```bash
npx freegameui search sword --type icon
npx freegameui search confirm --type button --color greens
npx freegameui download ic_item_sword-iron_01 --out assets/ui
npx freegameui taxonomy
```

See [cli/README.md](cli/README.md) for all commands and options.

## What's included

| Type | Name | Contents |
|------|------|----------|
| CLI | [`freegameui`](cli/) | `search` / `get` / `taxonomy` / `download` (`--json` for agents) |
| Skill | [`find-game-ui-assets`](game-ui-assets/skills/find-game-ui-assets/SKILL.md) | Search-and-save workflow for game UI assets |

## License

- **Assets**: CC0 1.0 Universal (public domain). Free to use, modify, and redistribute for any purpose, commercial or not.
- **This skill / CLI**: [LICENSE](LICENSE) (CC0 1.0)
