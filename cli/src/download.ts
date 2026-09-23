import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ApiClient, httpGet } from "./api.js";

export type Format = "svg" | "png" | "both";
export const FORMATS: readonly Format[] = ["svg", "png", "both"];

// Asset names come from the API (e.g. ic_item_sword-iron_01). Reject anything else so a
// name can never escape the output directory.
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/;

export interface DownloadReport {
  saved: { name: string; format: "svg" | "png"; path: string }[];
  skipped: { name: string; format: "svg" | "png"; path: string; reason: string }[];
  errors: { name: string; kind: "not_found" | "invalid" | "backend"; message: string }[];
}

export async function download(
  api: ApiClient,
  names: string[],
  opts: { out: string; format: Format; force: boolean },
): Promise<DownloadReport> {
  const report: DownloadReport = { saved: [], skipped: [], errors: [] };
  await mkdir(opts.out, { recursive: true });

  for (const name of names) {
    if (!SAFE_NAME.test(name)) {
      report.errors.push({ name, kind: "invalid", message: `Invalid asset name: ${name}` });
      continue;
    }

    const meta = await api.asset(name);
    if (!meta.ok) {
      report.errors.push(
        meta.status === 404
          ? { name, kind: "not_found", message: `Asset not found: ${name}` }
          : { name, kind: "backend", message: `Lookup failed (${meta.reason})` },
      );
      continue;
    }

    const { svg_url, png_url } = meta.data;
    const wanted: ("svg" | "png")[] = [];
    if (opts.format === "svg" || opts.format === "both") {
      // Noise textures are PNG-only (svg_url is null) — fall back to PNG automatically.
      if (svg_url) wanted.push("svg");
      else if (opts.format === "svg") wanted.push("png");
    }
    if ((opts.format === "png" || opts.format === "both") && !wanted.includes("png")) wanted.push("png");

    for (const fmt of wanted) {
      const url = fmt === "svg" ? svg_url : png_url;
      if (!url) {
        report.errors.push({ name, kind: "not_found", message: `Asset ${name} has no ${fmt.toUpperCase()}` });
        continue;
      }
      const path = join(opts.out, `${name}.${fmt}`);
      if (existsSync(path) && !opts.force) {
        report.skipped.push({ name, format: fmt, path, reason: "exists (use --force to overwrite)" });
        continue;
      }
      const body = await httpGet<Uint8Array>(url, "bytes");
      if (!body.ok) {
        report.errors.push({ name, kind: "backend", message: `${fmt.toUpperCase()} download failed (${body.reason} from ${url})` });
        continue;
      }
      await writeFile(path, body.data);
      report.saved.push({ name, format: fmt, path });
    }
  }
  return report;
}
