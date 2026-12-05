import styles from "./page-loader.module.css";

export function PageLoader({ label, inline = false }: { label: string; inline?: boolean }) {
  return <div className={inline ? styles.section : styles.page}>
    <div className={styles.status} role="status">
      <span className={styles.indicator} aria-hidden="true">
        <span className={styles.orbit}>
          <span />
          <span />
          <span />
          <span />
        </span>
      </span>
      <span>{label}</span>
    </div>
  </div>;
}
