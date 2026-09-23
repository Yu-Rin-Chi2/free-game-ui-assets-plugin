export interface AssetResponse {
  name: string;
  asset_type: string;
  category: string;
  svg_url: string | null;
  png_url: string | null;
  tags: string[];
  nine_slice: unknown;
  meta: unknown;
  created_at: string;
  license?: string;
}

export type FetchResult<T> = { ok: true; data: T } | { ok: false; status: number; reason: string };

type BodyKind = "json" | "text" | "bytes";

let userAgent = "freegameui-cli";
export function setUserAgent(ua: string) {
  userAgent = ua;
}

// Resilient GET. Never throws, and retries once on TRANSIENT failures
// (network / 5xx / non-JSON HTML error page). 4xx are returned immediately.
// Mirrors apiGet() in the MCP server so both behave the same.
export async function httpGet<T>(url: string, kind: BodyKind): Promise<FetchResult<T>> {
  let last: FetchResult<T> = { ok: false, status: 0, reason: "unknown" };

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 300)); // brief backoff

    let res: Response;
    try {
      res = await fetch(url, {
        headers: {
          Accept: kind === "json" ? "application/json" : "*/*",
          "User-Agent": userAgent,
        },
      });
    } catch (e) {
      last = { ok: false, status: 0, reason: `network error: ${String(e)}` };
      continue;
    }

    if (res.status >= 400 && res.status < 500) {
      return { ok: false, status: res.status, reason: `HTTP ${res.status}` };
    }
    if (!res.ok) {
      last = { ok: false, status: res.status, reason: `HTTP ${res.status}` };
      continue;
    }

    try {
      if (kind === "json") {
        const ct = res.headers.get("content-type") ?? "";
        if (!ct.includes("application/json")) {
          // Likely a Cloudflare HTML error/challenge page served with 200 — transient.
          last = { ok: false, status: res.status, reason: `non-JSON response (content-type: ${ct || "unknown"})` };
          continue;
        }
        return { ok: true, data: (await res.json()) as T };
      }
      if (kind === "text") return { ok: true, data: (await res.text()) as T };
      return { ok: true, data: new Uint8Array(await res.arrayBuffer()) as T };
    } catch (e) {
      last = { ok: false, status: res.status, reason: `invalid body: ${String(e)}` };
      continue;
    }
  }
  return last;
}

export class ApiClient {
  constructor(private readonly base: string) {
    this.base = base.replace(/\/$/, "");
  }

  private get<T>(path: string) {
    return httpGet<T>(`${this.base}${path}`, "json");
  }

  search(opts: { query?: string; type?: string; category?: string; color?: string; limit: number }) {
    const params = new URLSearchParams();
    if (opts.query) params.set("q", opts.query);
    if (opts.type) params.set("type", opts.type);
    if (opts.category) params.set("category", opts.category);
    if (opts.color) params.set("color", opts.color);
    params.set("limit", String(opts.limit));
    return this.get<{ total: number; items: AssetResponse[] }>(`/assets?${params}`);
  }

  asset(name: string) {
    return this.get<AssetResponse>(`/assets/${encodeURIComponent(name)}`);
  }

  types() {
    return this.get<{ types: { asset_type: string; count: number }[] }>(`/meta/types`);
  }

  categories(type?: string) {
    const q = type ? `?type=${encodeURIComponent(type)}` : "";
    return this.get<{ categories: { asset_type?: string; category: string; count: number }[] }>(`/meta/categories${q}`);
  }
}

// Trim the API row down to the fields an agent needs to pick + download an asset.
export function slim(a: AssetResponse) {
  return {
    name: a.name,
    asset_type: a.asset_type,
    category: a.category,
    tags: a.tags,
    svg_url: a.svg_url,
    png_url: a.png_url,
  };
}
