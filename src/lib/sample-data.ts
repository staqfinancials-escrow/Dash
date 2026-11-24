import { readFileSync } from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

export function readSampleTab(tabName: string): Record<string, string>[] {
  const csvPath = path.join(process.cwd(), "sample-data", `${tabName}.csv`);
  const content = readFileSync(csvPath, "utf-8");
  return parse(content, { columns: true, skip_empty_lines: true }) as Record<string, string>[];
}
