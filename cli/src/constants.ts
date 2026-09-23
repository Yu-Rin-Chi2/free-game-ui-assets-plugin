// Kept in sync with the game-ui-assets MCP server (free-game-ui-assets-backend/workers/assets-mcp).
export const ASSET_TYPES = [
  "icon",
  "button",
  "panel",
  "decoration",
  "noise",
  "shape",
  "gauge",
  "gradation",
] as const;

export const COLOR_GROUPS = ["reds", "yellows", "greens", "cyans", "blues", "purples", "mono"] as const;

export const DEFAULT_API_BASE = "https://api.freegameui.net";

export const DEFAULT_LIMIT = 12;
export const MAX_LIMIT = 50;

// Exit codes
export const EXIT_OK = 0;
export const EXIT_NOT_FOUND = 1;
export const EXIT_USAGE = 2;
export const EXIT_BACKEND = 3;
