import { FormEvent, KeyboardEvent, MouseEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { profileData } from '../api/data';
import { closest, commands, complete, Context, OpenTarget, parse, Theme, Welcome } from './commands';

interface Props {
  visible: boolean;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  open: (target: OpenTarget, url?: string) => void;
}

interface Entry {
  id: number;
  command: string;
  time: string;
  output: ReactNode;
}

const SHORTCUTS = ['about', 'experience', 'projects', 'skills', 'contact', 'curl /v1/projects', 'help'];
let nextId = 1;

const timeNow = () => new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

export default function Terminal({ visible, theme, setTheme, open }: Props) {
  // Opens with "about" already answered, so there is something to read before typing.
  const [entries, setEntries] = useState<Entry[]>(() => [
    { id: 0, command: 'about', time: timeNow(), output: <p>{profileData.summary}</p> },
  ]);
  const [welcome, setWelcome] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [recall, setRecall] = useState(0); // how many commands back the arrows have gone
  const [input, setInput] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const suffix = complete(input);

  const run = async (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    const past = [...history, command];
    setHistory(past);
    setRecall(0);
    setInput('');

    const { typed, name, arg } = parse(command);
    if (name === 'clear') {
      setWelcome(false);
      setEntries([]);
      return;
    }
    const id = nextId++;
    const ctx: Context = { run: (c) => latestRun.current(c), open, setTheme, theme, history: past };
    const guess = name ? null : closest(typed);
    const result = name ? commands[name].exec(arg, ctx) : (
      <p>
        {typed}: command not found.{' '}
        {guess
          ? <>Did you mean <button className="tv-link" onClick={() => ctx.run(guess)}>{guess}</button>?</>
          : <>Type <button className="tv-link" onClick={() => ctx.run('help')}>help</button> to see them all.</>}
      </p>
    );
    const time = timeNow();
    const pending = result instanceof Promise;
    setEntries((all) => [...all, { id, command, time, output: pending ? <p className="tv-soft">Sending</p> : result }]);
    if (pending) {
      const output = await result;
      setEntries((all) => all.map((e) => (e.id === id ? { ...e, output } : e)));
    }
  };

  // Commands printed on screen must call the current run, not the one from when they were printed.
  const latestRun = useRef(run);
  latestRun.current = run;

  // Show each answer from its first line.
  useLayoutEffect(() => {
    const last = screen.current?.lastElementChild as HTMLElement | null;
    if (entries.some((e) => e.id > 0) && last && screen.current) screen.current.scrollTop = last.offsetTop - 16;
  }, [entries]);

  useEffect(() => {
    if (visible && window.matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true });
  }, [visible]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Tab' && !e.shiftKey && suffix) {
      e.preventDefault();
      setInput(input + suffix);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const back = Math.min(history.length, Math.max(0, recall + (e.key === 'ArrowUp' ? 1 : -1)));
      setRecall(back);
      setInput(back ? history[history.length - back] : '');
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      run('clear');
    }
  };

  // Clicking empty space puts the cursor back in the prompt, unless text was being selected.
  const onClick = (e: MouseEvent) => {
    if (!(e.target as Element).closest('a, button') && !window.getSelection()?.toString()) field.current?.focus({ preventScroll: true });
  };

  return (
    <div className="tv-term" onClick={onClick}>
      <div className="tv-term-screen" ref={screen} role="log" tabIndex={0} aria-label="Terminal output">
        {welcome && <Welcome ctx={{ run: (c) => latestRun.current(c), open, setTheme, theme, history }} />}
        {entries.map((e) => (
          <div key={e.id} className="tv-term-entry">
            <p className="tv-term-command"><span>{e.command}</span><time className="tv-soft">{e.time}</time></p>
            {e.output}
          </div>
        ))}
      </div>
      <div className="tv-term-hints" role="group" aria-label="Commands to try">
        {SHORTCUTS.map((c) => <button key={c} onClick={() => run(c)}>{c}</button>)}
      </div>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); run(input); }}>
        <label htmlFor="terminal-input"><span className="tv-term-host">gaurav@portfolio</span> $</label>
        <div className="tv-term-input">
          <span aria-hidden="true"><i>{input}</i>{suffix}</span>
          <input
            id="terminal-input" ref={field} aria-label="Terminal command" value={input}
            onChange={(e) => { setInput(e.target.value); setRecall(0); }}
            onKeyDown={onKeyDown}
            autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck="false" enterKeyHint="go"
          />
        </div>
      </form>
    </div>
  );
}
