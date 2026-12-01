import styles from "./page-loader.module.css";

export function PageLoader({ label }: { label: string }) {
  return <main className={styles.page}>
    <div role="status">
      <span className="sr-only">{label}</span>
      <span className={styles.orbit} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
    </div>
  </main>;
}
