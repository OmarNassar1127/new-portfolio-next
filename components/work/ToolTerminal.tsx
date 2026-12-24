'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { tools, type Line } from './terminal-runs';
import s from './ToolTerminal.module.css';

/** `done` runs are printed in full. While one is running, `typed` counts characters and then `lines` output lines. */
const REST = { done: 1, typed: -1, lines: 0 };

/** A short terminal session per tool. The button runs the next command. */
export default function ToolTerminal() {
  const { t } = useLanguage();
  const reduce = usePrefersReducedMotion();
  const [tab, setTab] = useState(0);
  const [state, setState] = useState(REST);
  const body = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const tool = tools[tab];
  const next = tool.runs[state.done];
  const running = state.typed >= 0;

  // One tick at a time: type the command, pause, print the output.
  useEffect(() => {
    if (!running || !next) return;
    const { command, output } = next;
    const finished = state.typed >= command.length && state.lines >= output.length;
    const wait = finished ? 0 : state.typed < command.length ? 16 : state.lines === 0 ? 260 : 70;
    const timer = setTimeout(() => {
      setState((now) => {
        if (finished) return { ...REST, done: now.done + 1 };
        return now.typed < command.length ? { ...now, typed: now.typed + 1 } : { ...now, lines: now.lines + 1 };
      });
    }, wait);
    return () => clearTimeout(timer);
  }, [running, next, state]);

  useEffect(() => {
    if (body.current && (running || state.done > 1)) body.current.scrollTop = body.current.scrollHeight;
  }, [state, running]);

  const open = (i: number) => {
    setTab(i);
    setState(REST);
    if (body.current) body.current.scrollTop = 0;
  };
  const press = () => {
    if (running) return;
    if (!next) open(tab);
    else setState(reduce ? { ...REST, done: state.done + 1 } : { ...state, typed: 0 });
  };

  const shown = tool.runs.slice(0, state.done + (running ? 1 : 0));

  return (
    <div className={s.terminal}>
      <div className={s.tabs} role="tablist" aria-label={t('Tool', 'Tool')}>
        {tools.map((item, i) => (
          <button
            key={item.name}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`tool-tab-${i}`}
            aria-controls="tool-session"
            aria-selected={i === tab}
            tabIndex={i === tab ? 0 : -1}
            onClick={() => open(i)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
              open(1 - i);
              tabs.current[1 - i]?.focus();
            }}
          >
            {item.name} {item.version}
          </button>
        ))}
      </div>

      <p className={s.what}>{t(tool.what.en, tool.what.nl)}</p>

      <div ref={body} id="tool-session" role="tabpanel" aria-labelledby={`tool-tab-${tab}`} tabIndex={0} data-lenis-prevent translate="no" className={s.session}>
        {shown.map((run, i) => {
          const live = running && i === state.done;
          return (
            <div key={run.command}>
              {run.place && <p className={s.place}>{t(run.place.en, run.place.nl)}</p>}
              <p className={s.command}><span>$</span> {live ? run.command.slice(0, state.typed) : run.command}</p>
              {(live ? run.output.slice(0, state.lines) : run.output).map((line, j) => <Output key={j} line={line} />)}
            </div>
          );
        })}
      </div>

      <div className={s.bar}>
        <button type="button" aria-disabled={running} onClick={press}>
          <code>{next ? `$ ${next.command}` : `npm i -g ${tool.name}`}</code>
          <b>{next ? 'Run' : t('Start over', 'Opnieuw')}</b>
        </button>
      </div>
    </div>
  );
}

function Output({ line }: { line: Line }) {
  return <p>{line.map((part, i) => (typeof part === 'string' ? part : <span key={i} className={cn(s[part[0]])}>{part[1]}</span>))}</p>;
}
