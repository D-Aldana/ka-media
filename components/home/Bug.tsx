import { LocalClock } from "./LocalClock";
import styles from "./ScoreBug.module.css";

type Props = {
  total: number;
  location: string;
  /** What's on screen, in place of the city; the docked bug's segment graphic. */
  readout?: string | null;
};

export function Bug({ total, location, readout }: Props) {
  const where = readout ?? location;

  return (
    <div className={styles.bug}>
      <div className={styles.top}>
        <span className={styles.mark}>KA</span>
        <span className={styles.name}>Media</span>
        <span className={styles.gp}>
          {String(total).padStart(2, "0")}
          <span className={styles.unit} aria-hidden>
            GP
          </span>
          <span className="sr-only"> games photographed</span>
        </span>
      </div>
      <div className={styles.bottom}>
        {where && (
          <span className={styles.where}>
            <span className={styles.dot} aria-hidden />
            {/* Keyed so each new segment wipes in fresh. */}
            <span key={where} className={styles.readout}>
              {where}
            </span>
          </span>
        )}
        <LocalClock className={styles.clock} />
      </div>
    </div>
  );
}
