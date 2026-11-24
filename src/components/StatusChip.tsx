import type { Status } from "@/lib/status";
import styles from "./StatusChip.module.css";

const STATUS_LABEL: Record<Status, string> = {
  critical: "Critical",
  warn: "On watch",
  ok: "On track",
};

const STATUS_ICON: Record<Status, string> = {
  critical: "✕",
  warn: "●",
  ok: "✓",
};

export function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`${styles.chip} ${styles[`chip-${status}`]}`}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span> {STATUS_LABEL[status]}
    </span>
  );
}
