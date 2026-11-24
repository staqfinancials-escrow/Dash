import type { CriteriaBreach } from "@/lib/criteria";
import { formatMetricValue } from "@/lib/format";
import { StatusChip } from "./StatusChip";
import styles from "./CriteriaTable.module.css";

/** Which acceptance criteria are being breached, and by how much (section 3's risk-section table). */
export function CriteriaTable({ criteria }: { criteria: CriteriaBreach[] }) {
  return (
    <figure className={styles.wrapper}>
      <figcaption className={styles.caption}>Acceptance criteria breaches</figcaption>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Criterion</th>
              <th scope="col">Rule</th>
              <th scope="col">Share breaching</th>
              <th scope="col">Limit</th>
              <th scope="col">Loans</th>
            </tr>
          </thead>
          <tbody>
            {criteria.map((c) => (
              <tr key={c.criterion}>
                <td>
                  <StatusChip status={c.status} />
                </td>
                <td>{c.criterion}</td>
                <td>{c.rule}</td>
                <td>{formatMetricValue("%", c.shareBreachingPct)}</td>
                <td>{formatMetricValue("%", c.limitPct)}</td>
                <td>{c.count.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
