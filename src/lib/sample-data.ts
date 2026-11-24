import { readFileSync } from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

export function readSampleTab(packId: string, tabName: string): Record<string, string>[] {
  const csvPath = path.join(process.cwd(), "sample-data", packId, `${tabName}.csv`);
  const content = readFileSync(csvPath, "utf-8");
  return parse(content, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
}
