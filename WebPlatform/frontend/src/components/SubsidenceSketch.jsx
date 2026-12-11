import React, { useEffect, useRef, useState } from 'react';

/**
 * SubsidenceSketch — the hand-drawn cross-section used by the technology
 * section on the landing page.
 *
 * Why a drawing: "backscatter amplitude regression" means nothing to the
 * person whose kitchen wall has a new crack. A single pencil cross-section —
 * satellite overhead, ground in the middle, coal seam at the bottom, arrows
 * where the surface drops — carries the whole idea before a single sentence
 * is read.
 *
 * Rules borrowed from SketchIcons.jsx:
 *  - no fills, no gradients, `stroke="currentColor"` only
 *  - every stroke is `pathLength={100}`, so the CSS draw-on animation in
 *    index.css (`.jw-sketch` / `.jw-sketch-draw`) can pencil it in
 *  - the lines are deliberately wonky and occasionally overshoot, the way a
 *    field sketch does
 *
 * The drawing only pencils itself in once it scrolls into view, and stays
 * still for visitors who asked their OS for less motion.
 */

const P = ({ d, delay = 0, ...rest }) => (
  <path
    d={d}
    pathLength={100}
    style={delay ? { animationDelay: `${delay}ms` } : undefined}
    {...rest}
  />
);

/* Hatch marks inside the coal seam. */
const SEAM_HATCHES = [
  'M64 326l-7 13',
  'M132 330l-7 13',
  'M206 326l-7 13',
  'M268 332l-7 13',
  'M336 328l-7 13',
  'M402 331l-7 13',
  'M470 327l-7 13',
  'M538 330l-7 13'
];

/* Small flame ticks drifting up from the burning seam. */
const SEAM_FLAMES = ['M186 316l4-9 5 7 5-8', 'M306 314l4-9 5 7 5-8', 'M430 312l4-9 5 7 5-8'];

const SubsidenceSketch = ({ language = 'en', className = '' }) => {
  const hi = language === 'hi';
  const ref = useRef(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === 'undefined') return undefined;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce || typeof IntersectionObserver === 'undefined') {
      setDrawn(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDrawn(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.18 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      <div className="jw-fieldcard jw-taped rounded-2xl border border-white/12 bg-[#0a0e16]/80 p-3 shadow-[0_24px_60px_-40px_rgba(0,0,0,0.9)] sm:p-5">
        <svg
          viewBox="0 0 640 366"
          className="jw-sketch h-auto w-full text-stone-300"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          role="img"
          aria-label={
            hi
              ? 'स्केच: सैटेलाइट ऊपर से रडार भेजता है, ज़मीन धंसती है और कोयले की सीम नीचे जलती है'
              : 'Sketch: a satellite sends radar down, the ground surface sinks, and the coal seam burns below'
          }
        >
          <g className={drawn ? 'jw-sketch-draw' : undefined}>
            {/* --- reading chart (top left): rate over time ---------------- */}
            <P d="M44 78v84h192" opacity={0.5} />
            <P d="M56 96l38 16 38 12 38 22 42 6" delay={140} />
            {[
              [56, 96],
              [94, 112],
              [132, 124],
              [170, 146],
              [212, 152]
            ].map(([cx, cy], index) => (
              <circle
                key={`pt-${cx}`}
                cx={cx}
                cy={cy}
                r={2.6}
                fill="currentColor"
                stroke="none"
                className="jw-beam"
                style={{ animationDelay: `${index * 140}ms` }}
              />
            ))}
            <text
              x="44"
              y="66"
              className="jw-hand"
              fontSize="16"
              fill="currentColor"
              stroke="none"
              opacity={0.65}
            >
              {hi ? 'धंसाव दर · mm/वर्ष' : 'Rate · mm/year'}
            </text>

            {/* --- satellite ------------------------------------------------ */}
            <circle cx="502" cy="72" r="22" className="jw-ring" strokeWidth={1} opacity={0.5} />
            <circle
              cx="502"
              cy="72"
              r="34"
              className="jw-ring"
              strokeWidth={0.9}
              opacity={0.35}
              style={{ animationDelay: '1200ms' }}
            />
            <P d="M488 62c8-4 20-4 28 0 4 8 4 18 0 26-8 4-20 4-28 0-4-8-4-18 0-26z" delay={200} />
            <P d="M484 72h-32M520 72h32" delay={300} opacity={0.85} />
            <P d="M452 64h-28l-4 16h28z" delay={340} />
            <P d="M552 64h28l4 16h-28z" delay={400} />
            <text
              x="545"
              y="40"
              className="jw-hand"
              fontSize="16"
              fill="currentColor"
              stroke="none"
              opacity={0.6}
            >
              Sentinel-1
            </text>

            {/* --- radar beams down to the surface -------------------------- */}
            <P d="M488 92L296 222" className="jw-beam" strokeWidth={1.1} />
            <P
              d="M496 96L360 226"
              className="jw-beam"
              strokeWidth={1.1}
              style={{ animationDelay: '260ms' }}
            />
            <P
              d="M504 100L430 226"
              className="jw-beam"
              strokeWidth={1.1}
              style={{ animationDelay: '520ms' }}
            />

            {/* --- ground surface, with the bowl where it has given way ----- */}
            <P d="M28 230c58-6 116 3 174 0" delay={620} />
            <P d="M202 230c26 1 42 9 56 17 18 10 42 12 62 5 20-7 30-18 52-20" delay={700} />
            <P d="M372 232c58-4 116 3 174 1 20 0 40-2 64-4" delay={760} />
            <text
              x="28"
              y="214"
              className="jw-hand"
              fontSize="16"
              fill="currentColor"
              stroke="none"
              opacity={0.6}
            >
              {hi ? 'ज़मीन' : 'ground'}
            </text>

            {/* --- 10 m pixels, and the arrows that show them dropping ------ */}
            <P d="M240 216h15v15h-15z" delay={800} strokeWidth={1.2} />
            <P d="M316 224h15v15h-15z" delay={840} strokeWidth={1.2} />
            <P d="M392 222h15v15h-15z" delay={880} strokeWidth={1.2} />
            <P d="M248 242v12M244 250l4 6 4-6" className="jw-sink" strokeWidth={1.3} />
            <P
              d="M324 250v12M320 258l4 6 4-6"
              className="jw-sink"
              strokeWidth={1.3}
              style={{ animationDelay: '700ms' }}
            />
            <P
              d="M400 248v12M396 256l4 6 4-6"
              className="jw-sink"
              strokeWidth={1.3}
              style={{ animationDelay: '1400ms' }}
            />
            <text
              x="192"
              y="276"
              className="jw-hand"
              fontSize="16"
              fill="currentColor"
              stroke="none"
              opacity={0.6}
            >
              {hi ? 'धंसाव' : 'sinking'}
            </text>

            {/* --- soil layer ---------------------------------------------- */}
            <P
              d="M30 288c60 6 120-6 180 0s120 8 180 2 120-8 180-2 46 5 68 4"
              delay={920}
              opacity={0.35}
            />

            {/* --- coal seam + the fires below it -------------------------- */}
            <P d="M28 320c50 6 100-6 150 0s100 8 150 2 100-8 150-2 66 6 88 4" delay={980} />
            <P d="M28 346c52-6 104 6 156 0s104-8 156-2 104 6 156 2 58-4 82-6" delay={1020} />
            <g opacity={0.4} strokeWidth={1}>
              {SEAM_HATCHES.map((d) => (
                <P key={d} d={d} delay={1100} />
              ))}
            </g>
            <g className="jw-beam" opacity={0.5} strokeWidth={1.1}>
              {SEAM_FLAMES.map((d, index) => (
                <path
                  key={d}
                  d={d}
                  pathLength={100}
                  style={{ animationDelay: `${index * 500}ms` }}
                />
              ))}
            </g>
            <text
              x="452"
              y="312"
              className="jw-hand"
              fontSize="16"
              fill="currentColor"
              stroke="none"
              opacity={0.6}
            >
              {hi ? 'कोयला सीम' : 'coal seam'}
            </text>

            {/* --- depth ruler on the right edge ---------------------------- */}
            <P d="M600 96v132" strokeWidth={0.9} opacity={0.25} />
            <P d="M594 100h12M594 132h12M594 164h12M594 196h12" strokeWidth={0.9} opacity={0.25} />
            <text
              x="608"
              y="150"
              className="jw-hand"
              fontSize="12"
              fill="currentColor"
              stroke="none"
              opacity={0.45}
              transform="rotate(90 608 150)"
            >
              {hi ? 'गहराई' : 'depth'}
            </text>
</g>
        </svg>
      </div>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-stone-500 sm:text-xs">
        <span className="mt-0.5 flex-shrink-0 font-mono text-stone-600">sketch 01</span>
        <span>
          {hi
            ? 'स्केच पढ़िए: ऊपर सैटेलाइट, बीच में ज़मीन, नीचे कोयले की सीम। जहाँ सतह धंसती है, वहाँ तीर नीचे की ओर जाता है — और बगल का छोटा ग्राफ़ वही हलचल महीनों में दर्ज करता रहता है।'
            : 'Reading it: satellite on top, ground in the middle, coal seam underneath. Where the surface gives way the arrow points down — and the small chart beside it keeps that movement, month after month.'}
        </span>
      </p>
    </div>
  );
};

export default SubsidenceSketch;
