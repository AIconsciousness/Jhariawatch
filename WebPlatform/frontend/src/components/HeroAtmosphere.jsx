import React from 'react';

/**
 * Hero atmosphere.
 *
 * Pure decoration for the dark hero band: coarse paper grain, drifting coal
 * dust and — the part visitors actually notice — a set of hand-drawn coal-seam
 * contours that are only visible inside a soft "headlamp" circle around the
 * pointer. The coordinates arrive as `--jw-px` / `--jw-py` CSS variables from
 * the hero <section>, so nothing here triggers a React re-render.
 *
 * Everything is `pointer-events-none` and every animation is disabled by the
 * `prefers-reduced-motion` block in index.css.
 */

/* Cross-section of the coalfield: wavy seam lines, a subsidence bowl and
   hatch marks. Drawn by hand, so the curves deliberately overshoot. */
const STRATA = [
  'M-20 84c110-24 214 16 322 4 108-13 176-44 284-32 108 13 176 46 284 34 108-12 176-44 284-32 44 5 74 16 96 21',
  'M-20 152c120 20 226-16 336-6 110 11 172 40 282 30 110-11 180-42 288-30 108 13 186 46 294 34',
  'M-20 220c100-18 206 20 314 10 108-11 176-40 284-30 108 11 176 42 284 30 108-11 186-36 294-24',
  'M-20 288c112 16 214-14 322-4 108 11 176 38 284 28 108-11 176-40 284-28 108 13 190 42 300 32',
  'M-20 356c104-20 208 18 316 8 108-11 176-40 284-30 108 11 176 42 284 30 108-11 186-38 294-26',
  'M-20 424c116 18 220-16 328-6 108 11 176 40 284 30 108-11 176-42 284-30 108 13 186 42 294 32',
  'M-20 492c104-16 210 20 318 10 108-11 176-40 284-30 108 11 176 42 284 30 108-11 186-38 294-26'
];

const BOWLS = [
  'M846 210c42-27 100-23 135 6 35 29 41 77 12 110-29 33-88 39-129 14-41-25-60-79-35-112 8-11 11-13 17-18',
  'M878 232c26-16 63-14 85 4 22 18 26 48 8 69-18 21-55 25-81 9-26-16-38-50-22-70 5-7 7-9 10-12',
  'M902 252c14-9 34-7 46 3 12 10 14 26 4 37-10 11-30 14-44 5-14-9-20-27-12-38 3-4 4-5 6-7'
];

const HATCHES = [
  'M120 120l14 26',
  'M212 116l12 24',
  'M336 140l14 26',
  'M470 112l12 24',
  'M604 146l14 26',
  'M742 116l12 24',
  'M1010 132l14 26',
  'M1120 118l12 24',
  'M180 300l-13 25',
  'M330 288l-12 24',
  'M520 316l-13 25',
  'M700 292l-12 24',
  'M1050 306l-13 25',
  'M240 468l13 25',
  'M430 456l-12 24',
  'M620 484l13 25',
  'M900 462l-12 24'
];

const MOTES = [
  { left: '8%', top: '72%', size: 3, delay: 0, duration: 17 },
  { left: '17%', top: '86%', size: 2, delay: 2.4, duration: 21 },
  { left: '26%', top: '64%', size: 2, delay: 5.1, duration: 15 },
  { left: '38%', top: '88%', size: 3, delay: 1.2, duration: 19 },
  { left: '47%', top: '70%', size: 2, delay: 7.4, duration: 23 },
  { left: '58%', top: '92%', size: 2, delay: 3.6, duration: 16 },
  { left: '67%', top: '66%', size: 3, delay: 6.2, duration: 20 },
  { left: '78%', top: '84%', size: 2, delay: 0.8, duration: 18 },
  { left: '86%', top: '74%', size: 2, delay: 4.5, duration: 22 },
  { left: '93%', top: '90%', size: 3, delay: 8.1, duration: 17 }
];

const Seam = ({ masked = false }) => (
  <svg
    viewBox="0 0 1200 560"
    preserveAspectRatio="xMidYMid slice"
    className={
      masked
        ? 'jw-strata absolute inset-0 h-full w-full text-emerald-300/60'
        : 'absolute inset-0 h-full w-full text-slate-400/40'
    }
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <g strokeWidth={masked ? 1.2 : 1}>
      {STRATA.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
    <g strokeWidth={masked ? 1 : 0.8} opacity={0.75}>
      {BOWLS.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
    <g strokeWidth={0.9} opacity={0.55}>
      {HATCHES.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  </svg>
);

const HeroAtmosphere = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
    {/* seams — barely there, then revealed under the headlamp */}
    <div className="absolute inset-0 opacity-[0.07]">
      <Seam />
    </div>
    <div className="absolute inset-0 opacity-70">
      <Seam masked />
    </div>

    {/* warm lamp light that travels with the pointer */}
    <div className="jw-headlamp absolute inset-0" />

    {/* coal dust */}
    <div className="absolute inset-0">
      {MOTES.map((mote, index) => (
        <span
          key={index}
          className="jw-mote absolute rounded-full bg-slate-300/40"
          style={{
            left: mote.left,
            top: mote.top,
            height: `${mote.size}px`,
            width: `${mote.size}px`,
            animationDelay: `${mote.delay}s`,
            animationDuration: `${mote.duration}s`
          }}
        />
      ))}
    </div>

    {/* paper grain on top of everything */}
    <div className="jw-grain absolute inset-0" />
  </div>
);

export default HeroAtmosphere;
