import type { StatusTableRow } from "@/lib/extra-tables";
import { formatMetricValue } from "@/lib/format";
import { StatusChip } from "./StatusChip";
import styles from "./StatusTable.module.css";

/**
 * A pack-agnostic status table (section 4's "table with status chips" chart
 * type): any list of named rows checked against a limit. Section 7's
 * acceptance-criteria breaches is one instance — a different pack's own
 * status table needs no changes here, only its own pack config.
 */
export function StatusTable({ title, rows }: { title: string; rows: StatusTableRow[] }) {
  const hasRules = rows.some((r) => r.rule);
  const hasCounts = rows.some((r) => r.count !== null);

  return (
    <figure className={styles.wrapper}>
      <figcaption className={styles.caption}>{title}</figcaption>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Name</th>
              {hasRules && <th scope="col">Rule</th>}
              <th scope="col">Value</th>
              <th scope="col">Limit</th>
              {hasCounts && <th scope="col">Count</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>
                  <StatusChip status={row.status} />
                </td>
                <td>{row.name}</td>
                {hasRules && <td>{row.rule}</td>}
                <td>{formatMetricValue("%", row.value)}</td>
                <td>{formatMetricValue("%", row.limit)}</td>
                {hasCounts && <td>{row.count?.toLocaleString() ?? "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
