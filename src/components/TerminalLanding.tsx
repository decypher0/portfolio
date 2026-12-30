import { FormEvent, useEffect, useRef, useState } from 'react';
import { EndpointId, endpoints, parseUrl } from '../api/endpoints';

interface Props {
  goTo: (id: EndpointId) => void;
  openClient: (id: EndpointId) => void;
  openDocs: () => void;
}

const HELP = [
  ...endpoints.map((e, i) => `${i + 1}  ${e.id.padEnd(12)}go to ${e.title.toLowerCase()}`),
  '   curl <path>  open it in the API client',
  '   docs         open the API docs',
  '   clear        empty this terminal',
];

export default function TerminalLanding({ goTo, openClient, openDocs }: Props) {
  const [lines, setLines] = useState<{ text: string; command?: boolean }[]>([
    { text: "Hey, I am Gaurav. Thanks for visiting. Type 'help', or try one of these:" },
  ]);
  const [input, setInput] = useState('');
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [lines]);

  const run = (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    setInput('');
    const [name, arg = ''] = command.toLowerCase().split(/\s+/);
    const print = (...out: string[]) =>
      setLines((l) => [...l, { text: command, command: true }, ...out.map((text) => ({ text }))]);

    if (name === 'clear') return setLines([]);
    if (name === 'help' || name === 'hi') return print(...HELP);
    if (name === 'docs') return openDocs();
    if (name === 'curl') {
      const target = endpoints.find((e) => e.path === parseUrl(arg).path);
      return target ? openClient(target.id) : print(`curl: no endpoint at ${arg || '(empty)'}`);
    }
    const target = endpoints.find((e, i) => e.id === name || String(i + 1) === name || (name === 'about' && e.id === 'profile'));
    if (!target) return print(`${name}: command not found. Type 'help' for options.`);
    print(`Opening ${target.title.toLowerCase()}`);
    goTo(target.id);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(input);
  };

  return (
    <div className="tv-term">
      <div className="tv-term-body" ref={body} aria-live="polite">
        {lines.map((line, i) => (
          <div key={i} className={line.command ? 'tv-term-command' : undefined}>{line.text}</div>
        ))}
      </div>
      <div className="tv-term-hints">
        {['experience', 'curl /v1/projects', 'help'].map((c) => (
          <button key={c} onClick={() => run(c)}>{c}</button>
        ))}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="terminal-input">$</label>
        <input
          id="terminal-input"
          aria-label="Terminal command"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck="false"
        />
      </form>
    </div>
  );
}
