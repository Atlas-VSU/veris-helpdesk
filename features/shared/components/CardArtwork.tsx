import { cutoutPaths } from "./cutoutPaths";
import styles from "./CardArtwork.module.css";

export function CardArtwork() {
  return (
    <div className={styles.artwork} aria-hidden="true">
      <svg className={styles.flower} viewBox="0 0 100 100">
        <path d={cutoutPaths.flower} />
      </svg>
      <svg className={styles.ticket} viewBox="0 0 100 100">
        <path d={cutoutPaths.ticket} fillRule="evenodd" />
      </svg>
      <svg className={styles.star} viewBox="0 0 100 100">
        <path d={cutoutPaths.star} />
      </svg>
    </div>
  );
}
