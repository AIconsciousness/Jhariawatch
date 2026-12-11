import React from 'react';

/**
 * Hand-drawn ("pencil") icon set for the public site.
 *
 * Every shape is a single-weight ink stroke with a deliberate wobble so the
 * icons read as something a person drew in a field notebook, not as
 * machine-generated glyphs. Two rules keep the set consistent:
 *
 *  - no fills, no gradients: `stroke="currentColor"` only
 *  - every stroke carries `pathLength={100}` so CSS can animate the line as if
 *    it is being drawn again (`stroke-dasharray: 100` + dash offset)
 *
 * Companion CSS lives in `src/index.css` (`.jw-sketch` / `.jw-sketch-draw`).
 */

const P = ({ d, opacity, strokeWidth, ...rest }) => (
  <path d={d} pathLength={100} opacity={opacity} strokeWidth={strokeWidth} {...rest} />
);

const Sketch = ({ className = 'h-6 w-6', strokeWidth = 1.5, children, ...rest }) => (
  <svg
    viewBox="0 0 24 24"
    role="presentation"
    aria-hidden="true"
    focusable="false"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...rest}
  >
    {children}
  </svg>
);

/* ------------------------------------------------------------------ *
 * Features
 * ------------------------------------------------------------------ */

/** Satellite pass / radar monitoring. */
export const SketchSatellite = (props) => (
  <Sketch {...props}>
    {/* body */}
    <P d="M9.4 9.4c1.8-.4 3.6-.4 5.4 0 .4 1.8.4 3.6 0 5.4-1.8.4-3.6.4-5.4 0-.4-1.8-.4-3.6 0-5.4z" />
    {/* struts + solar panels */}
    <P d="M9.4 12.1H5.3M14.8 12.1h4.1" opacity={0.8} />
    <P d="M2.5 9.6c1-.3 2-.6 3-.8l.8 2.5c-1 .3-2 .6-3 .8z" />
    <P d="M21.5 9.6c-1-.3-2-.6-3-.8l-.8 2.5c1 .3 2 .6 3 .8z" />
    {/* beam cone down to the ground */}
    <P d="M12 15.1c-1.7 1.4-2.4 3-2.8 4.8M12 15.1c1.7 1.4 2.4 3 2.8 4.8" opacity={0.7} />
    {/* ground */}
    <P d="M6.7 19c3.6-1 7.4-1 11 0" />
    <P d="M9.6 21.2c1.6-.4 3.2-.4 4.8 0" opacity={0.35} />
  </Sketch>
);

/** Folded map with a location pin. */
export const SketchMap = (props) => (
  <Sketch {...props}>
    <P d="M3.4 6.2c1.9-.8 3.6-1.4 5.4-2.1 2.1.8 4.1 1.6 6.2 2.3 1.8-.7 3.5-1.3 5.3-1.9.1 4.5.1 9 .1 13.5-1.8.7-3.5 1.3-5.3 2-2.1-.8-4.1-1.6-6.2-2.4-1.8.7-3.6 1.4-5.4 2.1-.1-4.5-.1-9-.1-13.5z" />
    <P d="M8.9 4.2c.1 4.5.1 9.1 0 13.7M15.1 6.4c.1 4.5.1 9.1 0 13.7" opacity={0.4} strokeWidth={1} />
    <P d="M12 8.4c1.4 0 2.5 1.1 2.5 2.4 0 1.8-2.5 3.9-2.5 3.9s-2.5-2.1-2.5-3.9c0-1.3 1.1-2.4 2.5-2.4z" />
  </Sketch>
);

/** Bell — alert / notification. */
export const SketchBell = (props) => (
  <Sketch {...props}>
    <P d="M6.4 17.1c1.1-1 1.5-1.7 1.5-3.5 0-2.7 1.5-4.7 4.1-4.7s4.1 2 4.1 4.7c0 1.8.4 2.5 1.5 3.5-3.8.5-7.4.5-11.2 0z" />
    <P d="M10.4 19.3c.5 1 1 1.4 1.6 1.4.7 0 1.2-.5 1.6-1.4" />
    <P d="M12 8.5c0-1.1.1-1.7 0-2.4" opacity={0.7} />
    <P d="M4.9 9.3c-.9-1-1.3-2.1-1.2-3.3M19.1 9.3c.9-1 1.3-2.1 1.2-3.3" opacity={0.4} strokeWidth={1} />
  </Sketch>
);

/** Camera — photo report. */
export const SketchCamera = (props) => (
  <Sketch {...props}>
    <P d="M3.9 8.5c5.4-.3 10.8-.3 16.2 0 .2 3.3.2 6.6 0 9.9-5.4.3-10.8.3-16.2 0-.2-3.3-.2-6.6 0-9.9z" />
    <P d="M8.3 8.5c.5-.9.9-1.6 1.4-2.3.2-.3.4-.4.7-.4h3.2c.3 0 .5.1.7.4.5.7.9 1.4 1.4 2.3" />
    <P d="M12 9.9c1.7 0 3.1 1.4 3.1 3.1s-1.4 3.1-3.1 3.1-3.1-1.4-3.1-3.1 1.4-3.1 3.1-3.1z" />
    <P d="M10.1 11.4c-.5.5-.8 1.2-.8 1.9" opacity={0.45} strokeWidth={1} />
    <P d="M16.1 10.4c.3.1.5.3.6.6" opacity={0.45} strokeWidth={1} />
  </Sketch>
);

/** Shield with a tick — safety guidance. */
export const SketchShield = (props) => (
  <Sketch {...props}>
    <P d="M12 3.2c1.7.9 3.5 1.5 5.6 1.9.3 3.4 0 6.7-1 9.4-1 2.6-2.7 4.5-4.6 5.5-1.9-1-3.6-2.9-4.6-5.5-1-2.7-1.3-6-1-9.4 2.1-.4 3.9-1 5.6-1.9z" />
    <P d="M9.2 11.6c.7.7 1.3 1.5 1.9 2.2 1.3-1.6 2.6-3 4-4.4" />
    <P d="M12.7 17.4c1.6-1.4 2.6-3.2 3.1-5.2" opacity={0.3} strokeWidth={1} />
  </Sketch>
);

/** Two speech bubbles — Hindi + English. */
export const SketchLanguage = (props) => (
  <Sketch {...props}>
    <P d="M3 5.4c2.4-.4 4.8-.4 7.2 0 .2 1.7.2 3.4 0 5.1-2.4.4-4.8.4-7.2 0-.2-1.7-.2-3.4 0-5.1z" />
    <P d="M5.4 10.5c-.2.9-.5 1.6-1 2.3.9-.3 1.6-.7 2.2-1.2" />
    <P d="M5.1 7.4c1.1-.1 2.2-.1 3.3 0" opacity={0.55} strokeWidth={1} />
    <P d="M13 9.4c2.6-.4 5.2-.4 7.8 0 .2 1.9.2 3.8 0 5.7-2.6.4-5.2.4-7.8 0-.2-1.9-.2-3.8 0-5.7z" />
    <P d="M18.6 15.1c.2.9.5 1.6 1 2.3-.9-.3-1.6-.7-2.2-1.2" />
    <P d="M15.1 11.6c1.4-.1 2.8-.1 4.2 0" opacity={0.55} strokeWidth={1} />
  </Sketch>
);

/* ------------------------------------------------------------------ *
 * Statistics + "why it matters"
 * ------------------------------------------------------------------ */

/** Map pin. */
export const SketchPin = (props) => (
  <Sketch {...props}>
    <P d="M12 2.9c-3 0-5.4 2.4-5.4 5.4 0 3.6 4 8.4 5.1 9.6.2.2.4.2.6 0 1.1-1.2 5.1-6 5.1-9.6 0-3-2.4-5.4-5.4-5.4z" />
    <P d="M12 6.2c1.3 0 2.3 1 2.3 2.3S13.3 10.8 12 10.8 9.7 9.8 9.7 8.5 10.7 6.2 12 6.2z" />
    <P d="M7.4 19.9c3.1.4 6.2.4 9.3 0" opacity={0.35} strokeWidth={1} />
  </Sketch>
);

/** Two peaks — area under review. */
export const SketchMountain = (props) => (
  <Sketch {...props}>
    <P d="M2.8 18.7c1.9-3.6 3.6-6.9 5.4-10.1 1.8 3.1 3.4 6.4 5.2 10.1" />
    <P d="M11.6 18.7c1.4-2.6 2.6-4.9 3.9-7.2 1.7 2.4 3.2 4.7 4.7 7.2" />
    <P d="M2.6 18.9c6.3.4 12.6.4 18.9 0" opacity={0.8} />
    <P d="M6.6 12.1c.5.5 1.1 1.1 1.6 1.7M15.9 13.5c.4.4.8.9 1.2 1.4" opacity={0.4} strokeWidth={1} />
  </Sketch>
);

/** Three people — population / social impact. */
export const SketchPeople = (props) => (
  <Sketch {...props}>
    <P d="M12 4.3c1.5 0 2.7 1.2 2.7 2.7s-1.2 2.7-2.7 2.7-2.7-1.2-2.7-2.7 1.2-2.7 2.7-2.7z" />
    <P d="M7.9 18.8c0-2.5 1.8-4.5 4.1-4.5s4.1 2 4.1 4.5" />
    <P d="M5.4 6.6c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z" opacity={0.8} />
    <P d="M2.9 17.1c0-1.9 1.1-3.4 2.5-3.4" opacity={0.8} />
    <P d="M18.6 6.6c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2z" opacity={0.8} />
    <P d="M21.1 17.1c0-1.9-1.1-3.4-2.5-3.4" opacity={0.8} />
  </Sketch>
);

/** Warning triangle — hazard. */
export const SketchHazard = (props) => (
  <Sketch {...props}>
    <P d="M12 3.9c.3 0 .5.2.7.5 2.5 4.6 5 9.2 7.4 13.8.2.4 0 .7-.4.7-5.1.3-10.3.3-15.4 0-.4 0-.6-.3-.4-.7 2.4-4.6 4.9-9.2 7.4-13.8.2-.3.4-.5.7-.5z" />
    <P d="M12 9.2c0 1.6 0 3.1-.1 4.7" />
    <P d="M11.9 16.6c.2-.1.4-.1.5.1" />
    <P d="M8.6 14.6c1.6.3 3.2.3 4.8.1" opacity={0.25} strokeWidth={1} />
  </Sketch>
);

/** Jagged wall crack — structural damage. */
export const SketchCrack = (props) => (
  <Sketch {...props}>
    <P d="M4.1 4.4c5.3-.3 10.6-.3 15.9 0 .2 5.1.2 10.2 0 15.3-5.3.3-10.6.3-15.9 0-.2-5.1-.2-10.2 0-15.3z" opacity={0.45} />
    <P d="M13.8 4.6c-.9 2.1-1.8 3.6-3.1 5.2 1.1.6 1.9 1.3 2.6 2.2-1.6 1.3-2.9 2.7-3.9 4.4.7.6 1.3 1.3 1.8 2.1-1.3 1.8-2.5 3.5-3.4 5.4" />
  </Sketch>
);

/** Radiating signal — live / active. */
export const SketchRadio = (props) => (
  <Sketch {...props}>
    <P d="M11.9 11c.5 0 .9.4.9.9s-.4.9-.9.9-.9-.4-.9-.9.4-.9.9-.9z" />
    <P d="M15.2 8c1.9 2.1 1.9 5.9 0 8" />
    <P d="M8.8 8c-1.9 2.1-1.9 5.9 0 8" />
    <P d="M17.7 5.4c3.2 3.5 3.2 8.6 0 12.1" opacity={0.6} />
    <P d="M6.3 5.4c-3.2 3.5-3.2 8.6 0 12.1" opacity={0.6} />
  </Sketch>
);

/* ------------------------------------------------------------------ *
 * Editorial / UI
 * ------------------------------------------------------------------ */

/** Newspaper page. */
export const SketchNewspaper = (props) => (
  <Sketch {...props}>
    <P d="M5 4.9c3.9-.3 7.8-.3 11.7 0 .2 4.6.2 9.2 0 13.8-3.9.3-7.8.3-11.7 0-.2-4.6-.2-9.2 0-13.8z" />
    <P d="M7.4 8.3c2.4-.2 4.8-.2 7.2-.1" />
    <P d="M7.4 11.2c1.6-.1 3.2-.1 4.8 0M7.4 13.4c1.6-.1 3.2-.1 4.8 0M7.4 15.6c1.2-.1 2.4-.1 3.6 0" opacity={0.7} strokeWidth={1.2} />
    <P d="M13.6 10.7c1-.1 2-.1 3 0 .1.9.1 1.8 0 2.7-1 .1-2 .1-3 0-.1-.9-.1-1.8 0-2.7z" opacity={0.5} strokeWidth={1.1} />
  </Sketch>
);

/** Pencil tick. */
export const SketchCheck = (props) => (
  <Sketch {...props}>
    <P d="M4.9 12.6c1.3 1.2 2.4 2.6 3.5 4.1 3-3.6 5.9-6.9 9-10.1" />
  </Sketch>
);

/** Hand-drawn arrow pointing right. */
export const SketchArrowRight = (props) => (
  <Sketch {...props}>
    <P d="M3.9 12.1c4.6.2 9.2.2 13.8 0" />
    <P d="M13.6 7.8c1.4 1.4 2.8 2.8 4.1 4.3-1.3 1.4-2.7 2.8-4.2 4.1" />
  </Sketch>
);

/** Hand-drawn arrow pointing up-right. */
export const SketchArrowUpRight = (props) => (
  <Sketch {...props}>
    <P d="M7.4 16.7c2.9-2.9 5.7-5.8 8.6-8.7" />
    <P d="M10 7.6c2.1-.2 4.2-.2 6.3-.1.2 2.1.2 4.2 0 6.3" />
  </Sketch>
);

/** Handset. */
export const SketchPhone = (props) => (
  <Sketch {...props}>
    <P d="M5.4 4.6c.7-.5 1.6-.3 2.1.4l1.6 2.2c.4.6.3 1.4-.2 2l-.6.7c-.2.2-.2.5 0 .7 1 1.1 2.2 2 3.5 2.7.3.1.6.1.8-.1l.7-.6c.6-.5 1.4-.6 2-.2l2.2 1.5c.7.5.9 1.4.4 2.1-.9 1.3-2.4 2-3.9 1.7-4.4-.9-7.9-4.4-8.8-8.8-.3-1.5.4-3 1.7-3.9z" />
  </Sketch>
);

/** Clock. */
export const SketchClock = (props) => (
  <Sketch {...props}>
    <P d="M12 4.1c4.2-.2 7.8 3.3 7.9 7.5.1 4.3-3.4 7.9-7.7 8-4.3.1-7.9-3.4-8-7.7 0-4.2 3.5-7.7 7.8-7.8z" />
    <P d="M12 8.2c0 2.1 0 3.9 0 5.6 1.1.6 2.1 1.2 3.1 1.8" />
  </Sketch>
);

/** Circular refresh arrows. */
export const SketchRefresh = (props) => (
  <Sketch {...props}>
    <P d="M4.4 12.4c.1-3.8 3.2-6.8 7-6.8 2.3 0 4.4 1.2 5.6 3" />
    <P d="M19.6 11.6c-.1 3.8-3.2 6.8-7 6.8-2.3 0-4.4-1.2-5.6-3" />
    <P d="M17.2 5.5c-.2 1.2-.4 2.3-.6 3.4 1.2.1 2.4.2 3.5.3" />
    <P d="M6.8 18.5c.2-1.2.4-2.3.6-3.4-1.2-.1-2.4-.2-3.5-.3" />
  </Sketch>
);

/** Heart-rate line — live feed. */
export const SketchActivity = (props) => (
  <Sketch {...props}>
    <P d="M2.7 12.6c1.4-.1 2.7-.1 4.1 0 .7-2 1.4-4 2.1-6.1 1.1 4.4 2.3 8.8 3.4 13.2.8-2.4 1.6-4.7 2.4-7.1.6 1 1.2 2.1 1.9 3.1 1.6.1 3.1.1 4.7 0" />
  </Sketch>
);

/** Hamburger. */
export const SketchMenu = (props) => (
  <Sketch {...props}>
    <P d="M4.2 7.6c5.2-.3 10.4-.3 15.6 0M4.2 12.1c5.2-.3 10.4-.3 15.6 0M4.2 16.6c5.2-.3 10.4-.3 15.6 0" />
  </Sketch>
);

/** Cross. */
export const SketchClose = (props) => (
  <Sketch {...props}>
    <P d="M6.1 6.2c3.9 3.9 7.8 7.8 11.7 11.7M17.9 6.1C14 10 10.1 13.9 6.2 17.8" />
  </Sketch>
);

/** Chevron pointing down. */
export const SketchChevronDown = (props) => (
  <Sketch {...props}>
    <P d="M6.3 9.4c1.9 1.8 3.8 3.6 5.7 5.5 1.9-1.9 3.8-3.7 5.7-5.5" />
  </Sketch>
);

/** Download tray with an arrow. */
export const SketchDownload = (props) => (
  <Sketch {...props}>
    <P d="M12 3.4c.1 2.9.1 5.8 0 8.7" />
    <P d="M8.4 8.7c1.2 1.2 2.4 2.4 3.6 3.5 1.2-1.1 2.4-2.3 3.6-3.5" />
    <P d="M4.6 16.2c-.1 1.3-.1 2.6 0 3.9 4.9.3 9.9.3 14.8 0 .1-1.3.1-2.6 0-3.9" />
  </Sketch>
);

/** Hand-drawn arrow pointing left. */
export const SketchArrowLeft = (props) => (
  <Sketch {...props}>
    <P d="M20.1 12.1c-4.6.2-9.2.2-13.8 0" />
    <P d="M10.4 7.8c-1.4 1.4-2.8 2.8-4.1 4.3 1.3 1.4 2.7 2.8 4.2 4.1" />
  </Sketch>
);

/* ------------------------------------------------------------------ *
 * Commerce / contact / account
 * ------------------------------------------------------------------ */

/** Envelope. */
export const SketchMail = (props) => (
  <Sketch {...props}>
    <P d="M3.4 6.6c5.7-.3 11.4-.3 17.1 0 .2 3.6.2 7.2 0 10.8-5.7.3-11.4.3-17.1 0-.2-3.6-.2-7.2 0-10.8z" />
    <P d="M3.8 7.3c2.8 2.3 5.4 4.5 8.1 6.8 2.8-2.4 5.5-4.7 8.3-7" />
    <P d="M3.7 17c2.5-2.1 5-4.3 7.6-6.5M20.3 17c-2.5-2.1-5-4.3-7.6-6.5" opacity={0.4} strokeWidth={1} />
  </Sketch>
);

/** Receipt with a torn bottom edge. */
export const SketchReceipt = (props) => (
  <Sketch {...props}>
    <P d="M6.2 3.6c3.8-.3 7.6-.3 11.4 0 .2 4.3.2 8.6 0 12.9-.9-.4-1.8-.6-2.7-.1-1 .5-2 .7-3 .2s-2-.5-3 0-1.9.5-2.8.1c.1-4.4.2-8.7.1-13.1z" />
    <P d="M8.7 7.2c2.3-.2 4.6-.2 6.9-.1" />
    <P d="M8.7 10.1c1.5-.1 3-.1 4.5 0M8.7 12.6c1.1-.1 2.2-.1 3.3 0" opacity={0.6} strokeWidth={1.2} />
  </Sketch>
);

/** Credit card. */
export const SketchCard = (props) => (
  <Sketch {...props}>
    <P d="M2.9 6.4c6.1-.3 12.2-.3 18.3 0 .2 3.7.2 7.4 0 11.1-6.1.3-12.2.3-18.3 0-.2-3.7-.2-7.4 0-11.1z" />
    <P d="M3.1 9.9c6-.2 12-.2 18 0" />
    <P d="M6.1 13.9c1.7-.2 3.4-.2 5.1-.1M16.4 14c.8-.1 1.6-.1 2.4 0" opacity={0.6} strokeWidth={1.2} />
  </Sketch>
);

/** Padlock. */
export const SketchLock = (props) => (
  <Sketch {...props}>
    <P d="M5.7 10.7c4.2-.3 8.4-.3 12.6 0 .2 3.1.2 6.2 0 9.3-4.2.3-8.4.3-12.6 0-.2-3.1-.2-6.2 0-9.3z" />
    <P d="M8.4 10.5c0-1.9 0-3.3 0-4.1 0-1.3 1.6-2.6 3.6-2.6s3.6 1.3 3.6 2.6c0 .8 0 2.2 0 4.1" />
    <P d="M12 13.9c.9 0 1.5.7 1.5 1.5 0 .5-.2.9-.6 1.2.1.5.2.9.3 1.4-.8.2-1.6.2-2.4 0 .1-.5.2-.9.3-1.4-.4-.3-.6-.7-.6-1.2 0-.8.6-1.5 1.5-1.5z" />
  </Sketch>
);

/** Five-pointed star. */
export const SketchStar = (props) => (
  <Sketch {...props}>
    <P d="M12 3.4c.2 0 .4.2.5.4.8 1.9 1.5 3.7 2.3 5.5 2 .6 3.9 1.2 5.8 1.8.3.1.4.4.2.7-1.4 1.5-2.7 2.9-4 4.4.2 2 .5 3.9.7 5.9 0 .3-.3.6-.6.4-1.7-.9-3.4-1.9-5.1-2.8-1.7.9-3.4 1.9-5.1 2.8-.3.2-.6-.1-.6-.4.2-2 .5-3.9.7-5.9-1.4-1.5-2.7-2.9-4-4.4-.2-.3-.1-.6.2-.7 2-.6 3.9-1.2 5.8-1.8.8-1.8 1.5-3.6 2.3-5.5.1-.2.3-.4.5-.4z" />
  </Sketch>
);

/** Four-point sparkle. */
export const SketchSparkle = (props) => (
  <Sketch {...props}>
    <P d="M12 3.1c.4 2.4.8 4.7 1.3 7 2.3.5 4.6.9 7 1.3-2.4.4-4.7.8-7 1.3-.5 2.3-.9 4.6-1.3 7-.4-2.4-.8-4.7-1.3-7-2.3-.5-4.6-.9-7-1.3 2.4-.4 4.7-.8 7-1.3.5-2.3.9-4.6 1.3-7z" />
    <P d="M18.6 3.2c.1.9.2 1.7.3 2.6.9.1 1.7.2 2.6.3-.9.1-1.7.2-2.6.3-.1.9-.2 1.7-.3 2.6-.1-.9-.2-1.7-.3-2.6-.9-.1-1.7-.2-2.6-.3.9-.1 1.7-.2 2.6-.3.1-.9.2-1.7.3-2.6z" opacity={0.45} strokeWidth={1.1} />
  </Sketch>
);

/** Document page with folded corner. */
export const SketchDocument = (props) => (
  <Sketch {...props}>
    <P d="M6.2 3.5c2.5-.2 5-.2 7.5 0 .9 1.4 1.8 2.7 2.8 4 .1 4.4.1 8.8 0 13.1-3.4.2-6.8.2-10.3 0-.1-5.7-.1-11.4 0-17.1z" />
    <P d="M13.6 3.7c.1 1.4.1 2.7.1 4 1-.1 2-.1 3 0" opacity={0.7} />
    <P d="M8.6 11.2c2.2-.2 4.4-.2 6.6-.1M8.6 13.8c1.5-.1 3-.1 4.5 0M8.6 16.3c1.1-.1 2.2-.1 3.3 0" opacity={0.6} strokeWidth={1.2} />
  </Sketch>
);

/** Round seal with a tick — verified / included. */
export const SketchBadge = (props) => (
  <Sketch {...props}>
    <P d="M12 3.4c4.6-.2 8.5 3.6 8.6 8.2.1 4.6-3.6 8.5-8.2 8.6-4.6.1-8.5-3.6-8.6-8.2 0-4.6 3.6-8.4 8.2-8.6z" opacity={0.55} />
    <P d="M9.1 12.1c.8.8 1.5 1.7 2.2 2.6 1.4-1.9 2.8-3.5 4.3-5" />
  </Sketch>
);

/** Speech bubble. */
export const SketchChat = (props) => (
  <Sketch {...props}>
    <P d="M4.4 5.2c4.9-.3 9.8-.3 14.7 0 .2 2.7.2 5.4 0 8.1-3.4.3-6.8.3-10.2.1-.8.9-1.7 1.6-2.7 2.2.2-.8.4-1.6.5-2.4-1-.1-1.9-.3-2.8-.5.3-2.5.4-5 .5-7.5z" />
    <P d="M8.3 8.4c2.2-.2 4.4-.2 6.6-.1M8.3 11c1.4-.1 2.8-.1 4.2 0" opacity={0.6} strokeWidth={1.2} />
  </Sketch>
);

/** Head and shoulders. */
export const SketchUser = (props) => (
  <Sketch {...props}>
    <P d="M12 3.6c2.2 0 4 1.8 4 4s-1.8 4-4 4-4-1.8-4-4 1.8-4 4-4z" />
    <P d="M4.7 20.4c.3-3.6 3.4-6.4 7.3-6.4s7 2.8 7.3 6.4c-4.8.4-9.8.4-14.6 0z" />
  </Sketch>
);

/** Open eye — show password. */
export const SketchEye = (props) => (
  <Sketch {...props}>
    <P d="M2.6 12.1c2.5-3.6 5.6-5.4 9.4-5.4s6.9 1.8 9.4 5.4c-2.5 3.6-5.6 5.4-9.4 5.4s-6.9-1.8-9.4-5.4z" />
    <P d="M12 9.2c1.6 0 2.9 1.3 2.9 2.9s-1.3 2.9-2.9 2.9-2.9-1.3-2.9-2.9 1.3-2.9 2.9-2.9z" />
  </Sketch>
);

/** Struck-through eye — hide password. */
export const SketchEyeOff = (props) => (
  <Sketch {...props}>
    <P d="M2.8 12.1c2.4-3.5 5.5-5.3 9.2-5.3s6.8 1.8 9.2 5.3c-2.4 3.5-5.5 5.3-9.2 5.3s-6.8-1.8-9.2-5.3z" opacity={0.45} />
    <P d="M12 9.3c1.5 0 2.8 1.3 2.8 2.8s-1.3 2.8-2.8 2.8-2.8-1.3-2.8-2.8 1.3-2.8 2.8-2.8z" opacity={0.45} />
    <P d="M4.4 4.6c5 5 10 10 15 15" />
  </Sketch>
);

/** Office building — registered address. */
export const SketchOffice = (props) => (
  <Sketch {...props}>
    <P d="M5.4 20.3c-.2-5.6-.2-11.2 0-16.8 3.2-.3 6.4-.3 9.6 0 .3 5.6.3 11.2 0 16.8-3.2.3-6.4.3-9.6 0z" opacity={0.9} />
    <P d="M15.2 20.2c1.2-.1 2.3-.1 3.5 0 .1-3.6.1-7.2 0-10.8-1.2-.1-2.3-.1-3.5 0" />
    <P d="M8.2 7.4c.7-.1 1.4-.1 2.1 0M8.2 10.4c.7-.1 1.4-.1 2.1 0M8.2 13.4c.7-.1 1.4-.1 2.1 0" opacity={0.55} strokeWidth={1.2} />
    <P d="M11.6 16.4c0 1.3 0 2.6 0 3.9M3.9 20.4c5.4.2 10.8.2 16.2 0" opacity={0.85} />
  </Sketch>
);

export default Sketch;
