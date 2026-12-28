import { cutoutPaths as shapes } from "./cutoutPaths";
import styles from "./LandingArtwork.module.css";

export function LandingBackdrop() {
  return (
    <div className={styles.background} aria-hidden="true">
      <div>
        {[shapes.flower, shapes.oval, shapes.seal, shapes.star, shapes.heart, shapes.ticket].map(
          (path) => (
            <svg key={path} viewBox="0 0 100 100">
              <path d={path} fillRule="evenodd" />
            </svg>
          ),
        )}
      </div>
    </div>
  );
}
