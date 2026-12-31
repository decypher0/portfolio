import { useEffect, useRef, useState } from 'react';
import { Brand } from './brands';

// One small app, built a layer at a time. Each language adds the part it is good at.
const steps = [
  { name: 'SQL', does: 'SQL stores the claims', code: 'create table claims (\n  id      serial primary key,\n  name    text,\n  status  text\n);' },
  { name: 'Java', does: 'Java and Spring Boot serve them', code: '@GetMapping("/claims")\nList<Claim> open() {\n  return claims.findByStatus("open");\n}' },
  { name: 'JavaScript', does: 'JavaScript puts them on screen', code: 'const claims = await load("/claims");\nclaims.forEach((claim) => {\n  list.append(row(claim));\n});' },
  { name: 'Python', does: 'Python adds an AI summary', code: '@app.post("/summary")\ndef summary(claims: list[Claim]):\n    return llm.invoke(prompt(claims))' },
  { name: 'Docker', does: 'Docker ships it', code: 'FROM eclipse-temurin:17-jre\nCOPY app.jar .\nCMD ["java", "-jar", "app.jar"]' },
];
const KEY_MS = 26, REST_MS = 1500, END_MS = 4200;
const claims = [['Asha', 'Car', 'Approved'], ['Ravi', 'Home', 'In review'], ['Meera', 'Travel', 'Approved']];

const TOKENS = /("[^"]*"?)|(@[\w.]+)|\b(create|table|primary|key|serial|text|return|const|await|def|FROM|COPY|CMD|list|List)\b|(\b\d+\b)/g;
function colored(code: string) {
  const out = []; let from = 0;
  for (const m of code.matchAll(TOKENS)) {
    out.push(code.slice(from, m.index), <i key={m.index} className={m[1] ? 'jr-tok-text' : m[2] ? 'jr-tok-mark' : 'jr-tok-word'}>{m[0]}</i>);
    from = m.index! + m[0].length;
  }
  return [...out, code.slice(from)];
}

export default function Builder() {
  const box = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState(0);
  const [seen, setSeen] = useState(false);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { code, does } = steps[step];
  const finished = still || typed >= code.length;
  const built = still ? steps.length : step + (finished ? 1 : 0);

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || still) return;
    const last = step === steps.length - 1;
    const timer = window.setTimeout(() => {
      if (!finished) { setTyped(typed + 1); return; }
      setTyped(0); setStep(last ? 0 : step + 1);
    }, !finished ? (code[typed] === '\n' ? 160 : KEY_MS) : last ? END_MS : REST_MS);
    return () => window.clearTimeout(timer);
  }, [seen, still, step, typed, finished, code]);

  const part = (n: number) => `jr-part${built >= n ? ' jr-part-on' : ''}`;
  return (
    <figure className="jr-builder" ref={box}>
      <div className="jr-editor">
        <div className="jr-tabs">
          {steps.map((s, i) => (
            <button key={s.name} type="button" aria-label={`Show the ${s.name} part`} aria-pressed={i === step} onClick={() => { setStep(i); setTyped(0); }}>
              <Brand name={s.name} />
            </button>
          ))}
          <span>{steps[step].name}</span>
        </div>
        <pre aria-label={code}><code aria-hidden="true">{colored(still ? code : code.slice(0, typed))}{!still && <b />}</code></pre>
      </div>
      <div className={`jr-app${built >= 3 ? ' jr-app-styled' : ''}`} aria-hidden="true">
        <div className="jr-app-bar"><strong className={part(3)}>Claims</strong><em className={part(5)}>Live</em></div>
        <ul>
          {claims.map(([who, what, state], i) => (
            <li key={who} className={part(1)} style={{ transitionDelay: `${i * 0.12}s` }}>
              <span>{who}</span><span>{what}</span><mark className={part(2)} data-ok={state === 'Approved' || undefined} style={{ transitionDelay: `${i * 0.12}s` }}>{state}</mark>
            </li>
          ))}
        </ul>
        <p className={part(4)}><Brand name="AI chatbots" />Two claims are approved. Ravi's still needs a person to look at it.</p>
      </div>
      <figcaption>{does}</figcaption>
    </figure>
  );
}
