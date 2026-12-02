import styles from './Home.module.css';

/** Short sentences in a row: "Wrote code. Faced customers. Owned a product. Lead AI." */
export function PathLine({ words }: { words: ReadonlyArray<string> }) {
  return (
    <p className={styles.path}>
      {words.map((word) => (
        <span key={word}>{word}. </span>
      ))}
    </p>
  );
}
