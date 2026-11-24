import { readFileSync } from "fs";
import path from "path";
import { parse } from "yaml";
import type { Pack } from "./types";

const cache = new Map<string, Pack>();

/**
 * Pack files live at <repo root>/packs/<id>.yaml — sibling to sample-data/,
 * not under src/, since they're config, not code. Server-only (reads the
 * filesystem) — label lookups that a client component needs go through
 * lookup.ts instead, so those don't drag this file's fs/yaml imports into a
 * client bundle.
 */
export function loadPack(packId: string): Pack {
  const cached = cache.get(packId);
  if (cached) return cached;

  const filePath = path.join(process.cwd(), "packs", `${packId}.yaml`);
  const raw = readFileSync(filePath, "utf-8");
  const pack = parse(raw) as Pack;
  cache.set(packId, pack);
  return pack;
}
