const TOKEN = /("(?:\\.|[^\\"])*")(\s*:)?|\b(true|false|null|-?\d+(?:\.\d+)?)\b/g;

/** Pretty-prints a value as coloured JSON. */
export default function Json({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    out.push(text.slice(last, m.index));
    const kind = m[2] ? 'key' : m[1] ? 'str' : 'num';
    out.push(<span key={m.index} className={`tv-j-${kind}`}>{m[1] ?? m[3]}</span>, m[2]);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <pre className="tv-json" tabIndex={0}>{out}</pre>;
}
