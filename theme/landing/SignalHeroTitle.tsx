import { useEffect, useRef, useState } from 'react';
import './signal-title.css';

const verbs = ['Build', 'Learn', 'Code', 'Grow'];
const timing = { hold: 4200, erase: 120, type: 190, betweenWords: 600 };

export default function SignalHeroTitle() {
  const [text, setText] = useState(verbs[0]);
  const [phase, setPhase] = useState<'hold' | 'erase' | 'type'>('hold');
  const paused = useRef(false);
  const typed = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = typed.current;
    const context = document.createElement('canvas').getContext('2d');
    if (!element || !context) return;
    let disposed = false;
    const measure = () => {
      if (disposed) return;
      const style = getComputedStyle(element);
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      // Share the complete words' ink bounds across every typing phase.
      const metrics = context.measureText(verbs.join(''));
      element.style.setProperty('--caret-height', `${metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent}px`);
      element.style.setProperty('--caret-descent', `${-metrics.actualBoundingBoxDescent}px`);
    };
    measure();
    document.fonts.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { disposed = true; observer.disconnect(); };
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setTimeout>;
    let word = 0;
    let length = verbs[0].length;
    let stage: 'hold' | 'erase' | 'type' = 'hold';

    function schedule(delay: number) { timer = setTimeout(tick, delay); }
    function tick() {
      if (reduced.matches) return;
      if (paused.current || document.hidden) { schedule(150); return; }
      if (stage === 'hold') {
        stage = 'erase';
        setPhase(stage);
        schedule(timing.erase);
      } else if (stage === 'erase') {
        length--;
        setText(verbs[word].slice(0, length));
        if (length === 0) {
          word = (word + 1) % verbs.length;
          stage = 'type';
          setPhase(stage);
          schedule(timing.betweenWords);
        } else schedule(timing.erase);
      } else {
        length++;
        setText(verbs[word].slice(0, length));
        if (length === verbs[word].length) {
          stage = 'hold';
          setPhase(stage);
          schedule(timing.hold);
        } else schedule(timing.type);
      }
    }
    function restart() {
      clearTimeout(timer);
      word = 0;
      length = verbs[0].length;
      stage = 'hold';
      setText(verbs[0]);
      setPhase(stage);
      if (!reduced.matches) schedule(timing.hold);
    }
    restart();
    reduced.addEventListener('change', restart);
    return () => { clearTimeout(timer); reduced.removeEventListener('change', restart); };
  }, []);

  return <span className="signal-title" data-signal-title="" data-phase={phase} aria-hidden="true"
    onPointerEnter={event => { if (event.pointerType === 'mouse') paused.current = true; }}
    onPointerLeave={() => { paused.current = false; }}
    onPointerCancel={() => { paused.current = false; }}>
    <span className="signal-word signal-verb">
      <span ref={typed} className="signal-typed">{text || '\u200B'}<span className="signal-caret" /></span>
    </span>
    <span className="signal-word signal-with">with</span>
    <span className="signal-word signal-word-brand">Elexvx</span>
  </span>;
}
