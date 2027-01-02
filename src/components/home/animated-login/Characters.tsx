import { useEffect, useRef, useState } from 'react';

export type Field = 'email' | 'password';
interface Direction {
  focus: Field | null;
  reveal: boolean;
  rejected: boolean;
  typed: number;
  hasEmail: boolean;
  hasPassword: boolean;
  busy: boolean;
  returned: boolean;
}

// All positions are in the source film's 1600 x 1200 coordinate space.
// The four influence weights let the same outlines fold without cross-fading images.
const initial = { lean: 0, reach: 0, privacy: 0, sad: 0, look: 0, x: 848, y: 530, press: 0, email: 0, back: 0, meet: 0, typed: 0, peekV: 0, peekB: 0 };
type Pose = typeof initial;
const clamp = (v: number, min = -1, max = 1) => Math.min(max, Math.max(min, v));
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function usePose({ focus, reveal, rejected, typed, hasEmail, hasPassword, busy, returned }: Direction) {
  const art = useRef<SVGSVGElement>(null);
  const [pose, setPose] = useState<Pose>(initial);
  const actual = useRef({ ...initial });
  const pointer = useRef({ x: initial.x, y: initial.y, seen: false });
  useEffect(() => {
    const noMotion = reduced();
    let frame = 0;
    let last = 0;
    const started = performance.now();
    // Password on show: look away, then sneak a look, on a loop (eyes only).
    const peeking = reveal && hasPassword && !rejected && !busy && !noMotion;
    function tick(now: number) {
      frame = 0;
      const dt = last ? Math.min(now - last, 44) : 16;
      last = now;
      const leaning = !reveal && !rejected && !busy && Boolean(focus);
      const t = (now - started) % 2600;
      const target: Pose = {
        meet: Number(leaning && focus === 'password'),
        typed,
        peekV: Number(peeking && t > 650 && t < 1750),
        peekB: Number(peeking && t > 850 && t < 1900),
        lean: Number(leaning),
        reach: Number(leaning && (focus === 'password' || (focus === 'email' && hasEmail))),
        email: Number(focus === 'email'),
        privacy: Number(reveal && !rejected),
        sad: Number(rejected),
        back: Number(returned && !busy && !rejected),
        look: Number(pointer.current.seen),
        x: pointer.current.x,
        y: pointer.current.y,
        press: Number(busy),
      };
      const next = { ...actual.current };
      let moving = false;
      for (const k of Object.keys(next) as (keyof Pose)[]) {
        const gaze = k === 'x' || k === 'y' || k === 'look';
        const speed = gaze || k === 'peekV' || k === 'peekB' || k === 'typed' ? 68 : k === 'reach' ? 125 : k === 'privacy' ? 87 : 105;
        const delta = target[k] - next[k];
        if (noMotion || Math.abs(delta) < (gaze && k !== 'look' ? 0.3 : 0.001)) next[k] = target[k];
        else {
          next[k] += delta * (1 - Math.exp(-dt / speed));
          moving = true;
        }
      }
      actual.current = next;
      setPose(next);
      if (moving || peeking) frame = requestAnimationFrame(tick);
    }
    function schedule() {
      if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
    }
    function move(event: PointerEvent) {
      const matrix = art.current?.getScreenCTM();
      if (!matrix || event.pointerType === 'touch') return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      pointer.current = { x: point.x, y: point.y, seen: true };
      schedule();
    }
    function rest() { pointer.current = { x: initial.x, y: initial.y, seen: false }; schedule(); }
    if (!noMotion) {
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', rest);
      window.addEventListener('blur', rest);
    }
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', rest);
      window.removeEventListener('blur', rest);
    };
  }, [focus, reveal, rejected, typed, hasEmail, hasPassword, busy, returned]);
  return { art, pose };
}

function Eyes({ x, y, dx, dy, radius, distance, angle, blink, className }: {
  x: number; y: number; dx: number; dy: number; radius: number; distance: number; angle: number; blink: number; className: string;
}) {
  const r = radius;
  const d = distance / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(1 ${1 - blink * 0.94})`}>
      <g className={className}>
        <circle cx={-d} r={r} fill="white" /><circle cx={d} r={r} fill="white" />
        <circle cx={-d + dx} cy={dy} r={r * 0.5} /><circle cx={d + dx} cy={dy} r={r * 0.5} />
      </g>
    </g>
  );
}

export default function Characters(props: Direction) {
  const { art, pose } = usePose(props);
  const { x, y, look, lean, reach, privacy, sad, press, email, back, meet, typed, peekV, peekB } = pose;
  const mix = (from: number, to: number, w: number) => from + (to - from) * w;
  const reading = Math.min(lean, reach);
  // Blend: relaxed, watching the field, reading, turned away, rejected.
  const at = (base: number, watch = base, read = watch, shy = base, upset = base) =>
    base + (watch - base) * lean + (read - watch) * Math.min(lean, reach) + (shy - base) * privacy + (upset - base) * sad;
  const gaze = (center: number, half: number, home = 0) => home + (clamp((x - center) / (x < center ? 295 : half)) - home) * look;
  const vertical = (center: number) => clamp((y - center) / 375) * look;
  const px = gaze(505, 845, 0.60), py = vertical(460);
  const bx = gaze(606, 573, 0.125), by = vertical(574);
  const ox = gaze(444, 600, 0.72), oy = vertical(780);
  const yx = gaze(696, 460, 0.43), yy = vertical(661);
  const retry = look * clamp((705 - y) / 110, 0, 1) * clamp((x - 925) / 70, 0, 1);
  const top = at(411 + 14 * back, 409, 371, 426, 413);
  const purple = `M${at(416,477,560,415,416)} ${top}
    L${at(599,661,678,601,600)} ${at(411 + 14 * back,439-29*email,498,426,454)}
    Q${at(599,634,606,601,586)} ${at(487,506,568,501,523)} ${at(599,619,592,601,577)} ${at(571,584,700,573,552)}
    L${at(599,594,590,601,678)} 840 L${at(416,411,410,415,492)} 840
    L${at(416,427,402,415,382)} ${at(573,625,690,573,566)}
    Q${at(416,445,425,415,399)} ${at(465,485,510,462,480)} ${at(416,477,560,415,416)} ${top}Z`;
  const purpleX = at(505 + px * 45, 611-6*email, 607, 460, 524);
  const purpleY = at(445 + py * 16 + 21 * back, 447-10*email, 490, 472, 475);
  const purpleTilt = at(0, 8-8*email, 43, 0, 13);
  const surprise = clamp(lean + back, 0, 1);
  // Curved sides so the black block can fold towards the violet one.
  const blackTop = 604 + 14 * sad + 7 * retry;
  const black = `M${at(547,593,593,546,553)} ${at(547,550,587,547,blackTop)}
    L${at(664,711,708,664,670)} ${at(547,538+10*email,540,547,blackTop)}
    Q${at(664,688,734,664,667)} ${at(694,689,636,694,722)} 664 840
    H${at(547,547,600,547,547)}
    Q${at(547,570,614,546,550)} ${at(694,695,680,694,722)} ${at(547,593,593,546,553)} ${at(547,550,587,547,blackTop)}Z`;
  const blackX = at(606 + bx * 32, 673, 655, 579, 607-4*retry);
  const blackY = at(575 + by * 10, 569, 579, 654, 662+8*retry);
  const goldTop = at(612 + 11*look, 623-13*email, 608, 624, 624);
  const yellow = `M634 840 L${at(634,668,673,634,634)} ${goldTop+67}
    C${at(634,676,683,634,634)} ${goldTop+30} ${at(663,704,705,662,663)} ${goldTop} ${at(700,739,737,700,701)} ${goldTop}
    C${at(737,777,777,737,738)} ${goldTop} ${at(767,806,809,767,767)} ${goldTop+30} ${at(767,800,802,767,767)} ${goldTop+67} L767 840 Z`;
  const yellowX = at(700 + yx * 46, 803-15*email, 791, 655, 751);
  const yellowY = at(660 + yy * 18 + 9*look, 663 - email * 32, 631, 673, 693);
  const beak = at(700 + yx * 96, 793-15*email, 784, 660, 747);
  const wobble = sad*(1-2*retry);
  const orange = `M${at(282,287,288,279,289)} 840
    C${at(282,301,300,258,289)} ${at(750,742,752,741,741)} ${at(354,407,418,295,353)} ${at(678,657,666,661,686-20*retry)} ${at(445,491,491,398,428)} ${at(678,668,671,670,686-16*retry)}
    C${at(535,571,579,504,523)} ${at(678,670,671,679,685-22*retry)} ${at(608,629,627,595,605)} ${at(750,733,750,740,750)} ${at(608,611,610,602,599)} 840 Z`;
  const orangeX = at(444 + ox * 64, 532, 538, 360, 509+6*retry);
  const orangeY = at(773 + oy * 55, 717 - email * 5, 732, 747, 795-48*retry);
  // While typing the email both follow the caret; on the password field they look at each other.
  const follow = reading * (1 - meet);
  let purpleDx = at(2.9 * px * look, 2.7, 2, -3.1, 2.7);
  let purpleDy = at(py * 2, 0, -1.4, 0, 0.7);
  let blackDx = at(4.2 * bx + 2 * (1 - look), 4, 3, -1.5, 3);
  let blackDy = at(by * 4, -1, 0, -4, -3);
  purpleDx = mix(purpleDx + follow * (typed - 0.5) * 2, 2.9, meet);
  purpleDy = mix(purpleDy + follow * typed * 0.8, 1, meet);
  blackDx = mix(blackDx + follow * (typed - 0.5) * 3, -2.2, meet);
  blackDy = mix(blackDy + follow * typed, -3.9, meet);
  purpleDx = mix(purpleDx, 3, peekV);
  purpleDy = mix(purpleDy, 1, peekV);
  blackDx = mix(blackDx, 4.3, peekB);
  blackDy = mix(blackDy, -0.5, peekB);
  const lid = clamp(privacy * 1.7, 0, 1);
  return (
    <div className={`art-stage select-none ${props.returned ? 'turning-back' : ''}`} aria-hidden="true">
      <svg ref={art} viewBox="170 152 726 896" fill="#1c1d21" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="violet-mask"><path d={purple} /></clipPath>
          <clipPath id="night-mask"><path d={black} /></clipPath>
          <clipPath id="gold-mask"><path d={yellow} /></clipPath>
        </defs>
        <g className="violet character">
          <path d={purple} fill="#6a29ff" />
          <g clipPath="url(#violet-mask)">
            <Eyes x={purpleX} y={purpleY} distance={56} radius={6.1} dx={purpleDx} dy={purpleDy} angle={purpleTilt} blink={0} className="violet-gaze" />
            <g transform={`translate(${purpleX} ${purpleY}) rotate(${purpleTilt})`}>
              <path d="M-10 20Q0 21.6 10 20L11.5 26Q1 30 -11.5 26Z" opacity={clamp(1 - surprise - privacy - sad,0,1)} />
              <ellipse cy={23 - 11*back - 16*reach} rx="4" ry={17 - 10*reach} opacity={surprise} />
              <path d="M-11 24 Q0 15 11 24" stroke="currentColor" strokeWidth="5" fill="none" opacity={privacy + sad} />
            </g>
          </g>
        </g>
        <g className="night character">
          <path d={black} />
          <g clipPath="url(#night-mask)">
            <Eyes x={blackX} y={blackY} radius={9} distance={30.5} angle={at(0,-5+email*5,-22,0,0)} dx={blackDx} dy={blackDy} blink={press} className="night-gaze" />
          </g>
        </g>
        <g className="gold character">
          <path d={yellow} fill="#e6ca0b" />
          <g clipPath="url(#gold-mask)">
            <circle cx={yellowX - 40} cy={yellowY} r="4.7" /><circle cx={yellowX + 40} cy={yellowY} r="4.7" />
          </g>
          <g transform={`translate(${beak} ${at(yellowY+24, yellowY+21-11*email, yellowY+18,698,708)}) rotate(${at(0, -email * 20,-21,0,0)})`}>
            <path d={`M${at(-42,-28,-28,-42,-26)} ${wobble*5} C-11 ${-wobble*12} 4 ${wobble*7} ${at(42,28,28,42,21)} ${-4*wobble}`} fill="none" stroke="currentColor" strokeWidth="7" />
          </g>
        </g>
        <g className="apricot character">
          <path d={orange} fill="#ff8433" />
          <g transform={`translate(${orangeX} ${orangeY}) rotate(${at(-ox*(3+look*11),-11,5,7,6-17*retry)})`}>
            <g opacity={1-lid}>
              <circle cx="-36.5" cy="0" r="8" /><circle cx="36.5" cy="0" r="8" />
            </g>
            <path d="M-49 0Q-37 -10 -24 0M24 0Q37 -10 49 0" stroke="currentColor" fill="none" strokeWidth="5.5" opacity={lid} />
            <path d={`M-14 11Q2 12 17 11C15 ${24+9*look} -12 ${24+9*look} -14 11Z`} opacity={at(1,0,0,0,0)} />
            <circle cx="0" cy="14" r="7.3" opacity={lean} />
            <path d="M-11 17 Q0 8 11 17" stroke="currentColor" fill="none" strokeWidth="5" opacity={privacy + sad} />
          </g>
        </g>
      </svg>
    </div>
  );
}
