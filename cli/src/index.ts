#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { ApiClient, setUserAgent, slim } from "./api.js";
import {
  ASSET_TYPES,
  COLOR_GROUPS,
  DEFAULT_API_BASE,
  DEFAULT_LIMIT,
  EXIT_BACKEND,
  EXIT_NOT_FOUND,
  EXIT_OK,
  EXIT_USAGE,
  MAX_LIMIT,
} from "./constants.js";
import { download, FORMATS, type Format } from "./download.js";

const VERSION: string = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;

const HELP = `freegameui ${VERSION} — search & download CC0 game UI assets (https://freegameui.net)

Usage:
  freegameui search [query] [--type <t>] [--category <c>] [--color <g>] [--limit <n>]
  freegameui get <name>
  freegameui taxonomy [--type <t>]
  freegameui download <name...> [--out <dir>] [--format svg|png|both] [--force]

Search tips:
  query is the SUBJECT noun in English only (sword, coin, confirm, heart).
  Put the kind in --type and the color in --color — not in the query.
    e.g. "a red confirm button" -> freegameui search confirm --type button --color reds

Options:
  --type      ${ASSET_TYPES.join(" | ")}
  --color     ${COLOR_GROUPS.join(" | ")} (button / panel / gauge only)
  --limit     1-${MAX_LIMIT} (default ${DEFAULT_LIMIT})
  --out       output directory for download (default: current directory)
  --format    svg (default; noise is PNG-only and falls back to png) | png | both
  --force     overwrite existing files
  --json      machine-readable JSON output (recommended for AI agents)
  --api       API base URL (default ${DEFAULT_API_BASE}, env FREEGAMEUI_API)
  -h, --help  show this help
  -v, --version

Exit codes: 0 ok / 1 no results or not found / 2 usage error / 3 network or API error
All assets are CC0 1.0 — commercial use OK, no attribution required.`;

class UsageError extends Error {}

function oneOf<T extends string>(flag: string, value: string | undefined, allowed: readonly T[]): T | undefined {
  if (value === undefined) return undefined;
  if (!(allowed as readonly string[]).includes(value)) {
    throw new UsageError(`--${flag} must be one of: ${allowed.join(", ")} (got "${value}")`);
  }
  return value as T;
}

function backendMessage(action: string, reason: string) {
  return (
    `${action} failed (${reason}). The API may be temporarily unavailable — retry shortly. ` +
    `Public REST API: ${DEFAULT_API_BASE}/assets`
  );
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      type: { type: "string" },
      category: { type: "string" },
      color: { type: "string" },
      limit: { type: "string" },
      out: { type: "string" },
      format: { type: "string" },
      force: { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      api: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
    },
  });

  if (values.version) {
    console.log(VERSION);
    return EXIT_OK;
  }
  const [command, ...rest] = positionals;
  if (values.help || !command) {
    console.log(HELP);
    return values.help ? EXIT_OK : EXIT_USAGE;
  }

  setUserAgent(`freegameui-cli/${VERSION}`);
  const api = new ApiClient(values.api ?? process.env.FREEGAMEUI_API ?? DEFAULT_API_BASE);
  const json = values.json;
  const print = (value: unknown) => console.log(JSON.stringify(value, null, 2));
  const type = oneOf("type", values.type, ASSET_TYPES);

  switch (command) {
    case "search": {
      const limit = values.limit === undefined ? DEFAULT_LIMIT : Number(values.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
        throw new UsageError(`--limit must be an integer between 1 and ${MAX_LIMIT}`);
      }
      const r = await api.search({
        query: rest.join(" ") || undefined,
        type,
        category: values.category,
        color: oneOf("color", values.color, COLOR_GROUPS),
        limit,
      });
      if (!r.ok) {
        console.error(backendMessage("Search", r.reason));
        return EXIT_BACKEND;
      }
      const items = r.data.items.map(slim);
      if (json) {
        print({ total: r.data.total, returned: items.length, items });
      } else if (items.length === 0) {
        console.log("No results. Try a synonym / broader English noun, or drop the query and search by --type / --color.");
      } else {
        for (const a of items) {
          console.log(`${a.name}  [${a.asset_type}/${a.category}]  ${a.tags.join(", ")}`);
        }
        console.log(`\n${items.length} of ${r.data.total} shown. Save with: freegameui download <name> --out <dir>`);
      }
      return items.length === 0 ? EXIT_NOT_FOUND : EXIT_OK;
    }

    case "get": {
      const name = rest[0];
      if (!name) throw new UsageError("get requires an asset <name>");
      const r = await api.asset(name);
      if (!r.ok) {
        console.error(r.status === 404 ? `Asset not found: ${name}` : backendMessage("Lookup", r.reason));
        return r.status === 404 ? EXIT_NOT_FOUND : EXIT_BACKEND;
      }
      if (json) {
        print(r.data);
      } else {
        const a = r.data;
        console.log(`${a.name}  [${a.asset_type}/${a.category}]`);
        console.log(`tags:    ${a.tags.join(", ")}`);
        console.log(`svg_url: ${a.svg_url ?? "(none — PNG-only asset)"}`);
        console.log(`png_url: ${a.png_url ?? "(none)"}`);
        if (a.nine_slice) console.log(`nine_slice: ${JSON.stringify(a.nine_slice)}`);
        if (a.meta) console.log(`meta:    ${JSON.stringify(a.meta)}`);
      }
      return EXIT_OK;
    }

    case "taxonomy": {
      if (type) {
        const cats = await api.categories(type);
        if (!cats.ok) {
          console.error(backendMessage("Taxonomy", cats.reason));
          return EXIT_BACKEND;
        }
        if (json) print({ asset_type: type, categories: cats.data.categories });
        else for (const c of cats.data.categories) console.log(`${type}/${c.category}  (${c.count})`);
        return EXIT_OK;
      }
      const [types, cats] = await Promise.all([api.types(), api.categories()]);
      if (!types.ok || !cats.ok) {
        console.error(backendMessage("Taxonomy", !types.ok ? types.reason : !cats.ok ? cats.reason : ""));
        return EXIT_BACKEND;
      }
      if (json) {
        print({ types: types.data.types, categories: cats.data.categories });
      } else {
        for (const t of types.data.types) {
          const list = cats.data.categories
            .filter((c) => c.asset_type === t.asset_type)
            .map((c) => `${c.category}(${c.count})`);
          console.log(`${t.asset_type} (${t.count}): ${list.join(", ")}`);
        }
      }
      return EXIT_OK;
    }

    case "download": {
      if (rest.length === 0) throw new UsageError("download requires at least one asset <name>");
      const format = oneOf<Format>("format", values.format, FORMATS) ?? "svg";
      const report = await download(api, rest, { out: values.out ?? ".", format, force: values.force });
      if (json) {
        print({ ...report, license: "CC0-1.0" });
      } else {
        for (const s of report.saved) console.log(`saved    ${s.path}`);
        for (const s of report.skipped) console.log(`skipped  ${s.path} — ${s.reason}`);
        for (const e of report.errors) console.error(`error    ${e.name}: ${e.message}`);
        if (report.saved.length > 0) console.log("License: CC0 1.0 — commercial use OK, no attribution required.");
      }
      if (report.errors.some((e) => e.kind === "backend")) return EXIT_BACKEND;
      if (report.errors.length > 0) return EXIT_NOT_FOUND;
      return EXIT_OK;
    }

    default:
      throw new UsageError(`Unknown command: ${command}`);
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (e: unknown) => {
    // parseArgs throws TypeError with code ERR_PARSE_ARGS_* for unknown / malformed options.
    const isParseError = e instanceof Error && "code" in e && String((e as { code: unknown }).code).startsWith("ERR_PARSE_ARGS");
    if (e instanceof UsageError || isParseError) {
      console.error(`${(e as Error).message}\nRun "freegameui --help" for usage.`);
      process.exitCode = EXIT_USAGE;
      return;
    }
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = EXIT_BACKEND;
  },
);
