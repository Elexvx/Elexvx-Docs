import { useEffect, useId, useRef, useState } from 'react';
import './elexvx-mark.css';
import { useDocsLocale } from '../i18n';

type Expression = 'idle' | 'curious' | 'happy' | 'wink' | 'surprised' | 'love' | 'sleepy' | 'cheeky';
const greetings = ['嗨，今天想造点什么？', '代码可以等，先打个招呼～', '我负责卖萌，你负责创造。'];
const messages: Partial<Record<Expression, string[]>> = {
  happy: ['好耶！快乐编译通过！', '收到投喂：快乐 +1！'],
  wink: ['悄悄说：你刚刚超酷的。', '给你一个眼神，自己体会～'],
  surprised: ['哇！灵感突然蹦出来了！', '是谁按下了我的惊喜开关？'],
  love: ['今天也要喜欢自己的作品。', '这颗小心心，送给认真创造的你。'],
  cheeky: ['再戳一下，我可要卖萌了。', '我没偷懒，我在后台可爱。'],
  sleepy: ['正在缓存一个小小的梦…', '休息一下，灵感马上上线。'],
};
const reactions: Expression[] = ['happy', 'wink', 'surprised', 'love', 'cheeky', 'sleepy'];

/** A simple, soft companion whose eyes and gestures carry its personality. */
export default function ElexvxMark() {
  const { t } = useDocsLocale();
  const [expression, setExpression] = useState<Expression>('idle');
  const [message, setMessage] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const speechTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const speechSource = useRef<'greeting' | 'reaction'>('greeting');
  const greetingCycle = useRef(0);

  function say(text: string, source: 'greeting' | 'reaction') {
    clearTimeout(speechTimer.current);
    speechSource.current = source;
    setMessage(t(text));
    setSpeaking(true);
    speechTimer.current = setTimeout(() => setSpeaking(false), 3600);
  }

  function silence() {
    clearTimeout(speechTimer.current);
    setSpeaking(false);
  }

  function welcome() {
    if (reacting.current) return;
    say(greetings[greetingCycle.current++ % greetings.length], 'greeting');
  }
  const body = useRef<SVGGElement>(null);
  const gaze = useRef<SVGGElement>(null);
  const reaction = useRef<SVGGElement>(null);
  const motion = useRef<Animation | undefined>(undefined);
  const bubble = useRef<HTMLDivElement>(null);
  const bubbleMotion = useRef<Animation | undefined>(undefined);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hovering = useRef(false);
  const reacting = useRef(false);
  const cycle = useRef(0);
  const id = useId().replace(/:/g, '');

  function resetPose() {
    if (body.current) body.current.style.transform = 'none';
    if (gaze.current) gaze.current.style.transform = 'none';
  }

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reset = () => { resetPose(); motion.current?.cancel(); bubbleMotion.current?.cancel(); };
    reduced.addEventListener('change', reset);
    return () => {
      clearTimeout(resetTimer.current);
      clearTimeout(speechTimer.current);
      motion.current?.cancel();
      bubbleMotion.current?.cancel();
      reduced.removeEventListener('change', reset);
    };
  }, []);

  function enter(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse') return;
    hovering.current = true;
    if (!reacting.current) setExpression('curious');
    welcome();
  }

  function leave() {
    hovering.current = false;
    resetPose();
    if (!reacting.current) setExpression('idle');
    if (speechSource.current === 'greeting') silence();
  }

  function look(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    // Lean sideways with the crown anchored; hovering must not reduce headroom.
    if (body.current) body.current.style.transform = `translateX(${x * 3}px) skewX(${x * 1.5}deg)`;
    if (gaze.current) gaze.current.style.transform = `translate(${x * 8}px, ${y * 5}px) rotate(${x * 3}deg)`;
  }

  function greet(event: React.MouseEvent<HTMLButtonElement>) {
    const next = reactions[cycle.current++ % reactions.length];
    reacting.current = true;
    setExpression(next);
    const lines = messages[next]!;
    say(lines[Math.floor((cycle.current - 1) / reactions.length) % lines.length], 'reaction');
    clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => {
      reacting.current = false;
      setExpression(hovering.current ? 'curious' : 'idle');
    }, 1600);
    const node = reaction.current;
    if (!node) return;
    const start = getComputedStyle(node).transform;
    const bubbleStart = bubble.current ? getComputedStyle(bubble.current).translate : 'none';
    motion.current?.cancel();
    bubbleMotion.current?.cancel();
    if (event.detail === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const poses: Partial<Record<Expression, string[]>> = {
      happy: ['translateY(4px) scale(1.08,.92)', 'translateY(-12px) scale(.96,1.04)', 'translateY(2px) scale(1.05,.95)', 'translateY(-5px) scale(.99,1.01)', 'scale(1.01,.99)'],
      wink: ['rotate(-5deg)', 'rotate(12deg) translateY(-5px)', 'rotate(7deg)', 'rotate(10deg) translateY(-2px)', 'rotate(-2deg)'],
      surprised: ['translateY(3px) scale(1.06,.94)', 'translateY(-10px) scale(.92,1.08)', 'translateY(-5px) scale(.97,1.03)', 'translateY(1px) scale(1.04,.96)', 'scale(.99,1.01)'],
      love: ['rotate(-9deg) scale(1.03)', 'rotate(9deg) scale(1.03)', 'rotate(-7deg) scale(1.04)', 'rotate(6deg) scale(1.02)', 'rotate(-2deg)'],
      cheeky: ['scale(1.08,.92)', 'rotate(-12deg) translateX(-5px)', 'rotate(12deg) translateX(5px)', 'rotate(-8deg)', 'rotate(4deg)'],
      sleepy: ['translateY(4px) scale(1.03,.97)', 'rotate(7deg) translateY(7px) scale(1.06,.94)', 'rotate(7deg) translateY(7px) scale(1.06,.94)', 'rotate(-3deg) translateY(-2px)', 'rotate(1deg)'],
    };
    const frames = [start, ...poses[next]!, 'none'];
    motion.current = node.animate(frames.map((transform, i) => ({
      transform, offset: [0, .14, .34, .52, .7, .86, 1][i],
      easing: 'cubic-bezier(.22,.8,.3,1)',
    })), { duration: next === 'sleepy' ? 1250 : 850 });
    // Follow the two upward jumps so the close-set bubble stays clear of the head.
    const lift = next === 'happy' ? [0, -12, 0, -5, 0] : next === 'surprised' ? [0, -10, -5, 0, 0] : [0, 0, 0, 0, 0];
    const scale = event.currentTarget.getBoundingClientRect().width / 220;
    bubbleMotion.current = bubble.current?.animate(
      [bubbleStart, ...lift.map(y => `0px ${y * scale}px`), 'none'].map((translate, i) => ({
        translate, offset: [0, .14, .34, .52, .7, .86, 1][i],
        easing: 'cubic-bezier(.22,.8,.3,1)',
      })), { duration: next === 'sleepy' ? 1250 : 850 },
    );
  }

  return <><button type="button" className="elexvx-mark" aria-label={t('逗一逗小伙伴')} data-expression={expression} onClick={greet} onPointerEnter={enter} onPointerMove={look} onPointerLeave={leave} onPointerCancel={leave} onBlur={leave} onFocus={event => { if (event.currentTarget.matches(':focus-visible')) welcome(); }} onKeyDown={event => { if (event.key === 'Escape') silence(); }}>
    <svg viewBox="10 10 220 220" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-shell`} x1="88" y1="57" x2="145" y2="185" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--companion-shell-light, #fff)" /><stop offset="1" stopColor="var(--companion-shell-shade, #e4e4e7)" />
        </linearGradient>
      </defs>
      <g className="companion-idle"><g ref={body} className="companion-body"><g className="companion-press"><g ref={reaction} className="companion-reaction">
        <path d="M120 56C160 56 185 80 195 117C207 161 185 184 151 184C137 184 131 180 120 180C109 180 103 184 89 184C55 184 33 161 45 117C55 80 80 56 120 56Z" fill={`url(#${id}-shell)`} />
        <g ref={gaze} className="companion-gaze" stroke="#222225" strokeLinecap="round" strokeLinejoin="round">
          <g className="companion-cheeks" stroke="none" fill="#b9bdc3"><ellipse cx="84" cy="142" rx="8" ry="3.5" /><ellipse cx="156" cy="142" rx="8" ry="3.5" /></g>
          <g className="companion-face" data-face="idle">
            <g className="companion-eyes" fill="#222225" stroke="none"><rect x="96" y="118" width="11" height="19" rx="5.5" /><rect x="133" y="118" width="11" height="19" rx="5.5" /></g>
            <path d="M115 144Q120 149 125 144" strokeWidth="2.5" />
          </g>
          <g className="companion-face" data-face="curious">
            <g className="companion-eyes" fill="#222225" stroke="none"><rect x="96" y="117" width="11" height="19" rx="5.5" /><rect x="133" y="114" width="12" height="23" rx="6" /></g>
            <path d="M115 144Q121 150 127 143" strokeWidth="2.5" />
          </g>
          <g className="companion-face" data-face="happy">
            <path d="M95 128Q102 117 109 128M131 128Q138 117 145 128" strokeWidth="4.5" />
            <path d="M113 142H127Q126 152 120 152Q114 152 113 142Z" fill="#222225" strokeWidth="2" />
          </g>
          <g className="companion-face" data-face="wink">
            <rect x="96" y="118" width="11" height="19" rx="5.5" fill="#222225" stroke="none" />
            <path d="M134 124L142 129L134 133" strokeWidth="4" />
            <path d="M115 144Q122 151 128 142" strokeWidth="2.5" />
          </g>
          <g className="companion-face" data-face="surprised">
            <ellipse cx="101" cy="126" rx="7" ry="10" fill="#222225" stroke="none" /><ellipse cx="139" cy="126" rx="7" ry="10" fill="#222225" stroke="none" />
            <ellipse cx="120" cy="147" rx="4.5" ry="6" strokeWidth="2.5" />
          </g>
          <g className="companion-face" data-face="sleepy">
            <path d="M95 129Q101 134 107 129M133 129Q139 134 145 129" strokeWidth="3.5" />
            <ellipse cx="120" cy="147" rx="4" ry="3" strokeWidth="2.5" />
          </g>
          <g className="companion-face" data-face="cheeky">
            <path d="M96 120L104 127L96 133M144 120L136 127L144 133" strokeWidth="3.5" />
            <path d="M112 143Q120 151 128 143" strokeWidth="2.5" />
            <path d="M120 148V151Q124 156 127 150V146" fill="#a1a1aa" strokeWidth="2" />
          </g>
          <g className="companion-face" data-face="love">
            <path d="M101 137L92 127C86 119 97 114 101 122C105 114 116 119 110 127ZM139 137L130 127C124 119 135 114 139 122C143 114 154 119 148 127Z" fill="#222225" stroke="none" />
            <path d="M114 144Q120 152 126 144" strokeWidth="2.5" />
          </g>
        </g>
      </g></g></g></g>
    </svg>
  </button>
    <div ref={bubble} className="companion-bubble" data-visible={speaking} aria-hidden="true">{message}</div>
    <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{speaking ? message : ''}</span>
  </>;
}
