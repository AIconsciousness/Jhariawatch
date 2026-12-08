import type { ReactNode } from 'react';
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'map'
  | 'bell'
  | 'camera'
  | 'user'
  | 'chevronRight'
  | 'chevronLeft'
  | 'alert'
  | 'shield'
  | 'phone'
  | 'refresh'
  | 'logout'
  | 'check'
  | 'close'
  | 'globe'
  | 'info'
  | 'pin'
  | 'pulse'
  | 'settings'
  | 'crosshair'
  | 'eye'
  | 'eyeOff'
  | 'trend'
  | 'news'
  | 'edit'
  | 'award'
  | 'mail'
  | 'lock'
  | 'receipt'
  | 'sparkle';

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

const glyphs: Record<IconName, ReactNode> = {
  home: (
    <>
      <Path d="M4 10.5 12 4l8 6.5" />
      <Path d="M6 9.8V20h12V9.8" />
      <Path d="M10 20v-5.5h4V20" />
    </>
  ),
  map: (
    <>
      <Path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Z" />
      <Path d="M9 4v13" />
      <Path d="M15 6.5v13" />
    </>
  ),
  bell: (
    <>
      <Path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 18h15L18 15.5Z" />
      <Path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  camera: (
    <>
      <Path d="M4 8.5h3l1.5-2h7L17 8.5h3v10H4v-10Z" />
      <Circle cx="12" cy="13" r="3.2" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="8.5" r="3.8" />
      <Path d="M4.5 20c1.4-3.4 4.2-5.2 7.5-5.2s6.1 1.8 7.5 5.2" />
    </>
  ),
  chevronRight: <Polyline points="9.5 6 15.5 12 9.5 18" />,
  chevronLeft: <Polyline points="14.5 6 8.5 12 14.5 18" />,
  alert: (
    <>
      <Path d="M12 4.5 21 19.5H3L12 4.5Z" />
      <Path d="M12 10v4" />
      <Circle cx="12" cy="16.6" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  shield: (
    <>
      <Path d="M12 3.5 19.5 6v6c0 4.2-3 7.1-7.5 8.5C7.5 19.1 4.5 16.2 4.5 12V6L12 3.5Z" />
      <Path d="M9 12.2l2.2 2.2L15.4 10" />
    </>
  ),
  phone: (
    <Path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z" />
  ),
  refresh: (
    <>
      <Path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <Polyline points="20 3.5 20 7.5 16 7.5" />
    </>
  ),
  logout: (
    <>
      <Path d="M14 4.5H6v15h8" />
      <Path d="M12.5 12h8" />
      <Polyline points="17.5 8.5 21 12 17.5 15.5" />
    </>
  ),
  check: <Polyline points="5 12.5 10 17.5 19 6.5" />,
  close: (
    <>
      <Path d="M6.5 6.5l11 11" />
      <Path d="M17.5 6.5l-11 11" />
    </>
  ),
  globe: (
    <>
      <Circle cx="12" cy="12" r="8.2" />
      <Path d="M3.8 12h16.4" />
      <Path d="M12 3.8c2.4 2.2 3.6 5 3.6 8.2S14.4 18 12 20.2C9.6 18 8.4 15.2 8.4 12S9.6 6 12 3.8Z" />
    </>
  ),
  info: (
    <>
      <Circle cx="12" cy="12" r="8.2" />
      <Path d="M12 11v5.2" />
      <Circle cx="12" cy="7.9" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  pin: (
    <>
      <Path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21Z" />
      <Circle cx="12" cy="10" r="2.4" />
    </>
  ),
  pulse: (
    <>
      <Path d="M3 12.5h3.5l2-5 3.5 10 2.5-6.5 1.8 3.2H21" />
    </>
  ),
  settings: (
    <>
      <Circle cx="12" cy="12" r="2.8" />
      <Path d="M12 3.5v2.2M12 18.3v2.2M4.9 7.8l1.9 1.1M17.2 15.1l1.9 1.1M4.9 16.2l1.9-1.1M17.2 8.9l1.9-1.1" />
    </>
  ),
  crosshair: (
    <>
      <Circle cx="12" cy="12" r="7.4" />
      <Path d="M12 2.8v3.4M12 17.8v3.4M2.8 12h3.4M17.8 12h3.4" />
      <Circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  eye: (
    <>
      <Path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
      <Circle cx="12" cy="12" r="3.1" />
    </>
  ),
  eyeOff: (
    <>
      <Path d="M4 4l16 16" />
      <Path d="M2.8 12s3.3-5.9 9-6.2" />
      <Path d="M21.2 12s-3.3 5.9-9 6.2" />
      <Path d="M9.6 9.7a3.2 3.2 0 0 0 4.5 4.5" />
    </>
  ),
  trend: (
    <>
      <Path d="M3.5 17.5 9 11l3.6 3.4L20.5 6" />
      <Polyline points="16.5 6 20.5 6 20.5 10" />
      <Path d="M3.5 20.5h17" />
    </>
  ),
  news: (
    <>
      <Rect x={3} y={4.5} width={18} height={15} rx={2} />
      <Path d="M7 9h6" />
      <Path d="M7 12.5h10" />
      <Path d="M7 16h10" />
      <Rect x={14.5} y={8} width={3} height={3} rx={0.6} />
    </>
  ),
  edit: (
    <>
      <Path d="M4 20h4.2L19 9.2a2.1 2.1 0 0 0-3-3L5.2 17 4 20Z" />
      <Path d="M14.6 6.6 17.4 9.4" />
    </>
  ),
  award: (
    <>
      <Circle cx={12} cy={9} r={5.2} />
      <Path d="M8.6 13.4 7 21l5-2.6L17 21l-1.6-7.6" />
    </>
  ),
  mail: (
    <>
      <Rect x={3} y={5.5} width={18} height={13} rx={2} />
      <Path d="m3.8 7 8.2 6 8.2-6" />
    </>
  ),
  lock: (
    <>
      <Rect x={4.8} y={10.5} width={14.4} height={9.5} rx={2} />
      <Path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" />
      <Path d="M12 14.4v2.2" />
    </>
  ),
  sparkle: (
    <>
      <Path d="M12 3.5 13.7 9l5.5 1.7L13.7 12.4 12 18l-1.7-5.6L4.8 10.7 10.3 9 12 3.5Z" />
      <Path d="M18.5 16.5 19.3 19l2.5.8-2.5.8-.8 2.5" />
    </>
  ),
  receipt: (
    <>
      <Path d="M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6L8.4 20.5 6 18.9V3.5Z" />
      <Path d="M9.2 8.2h5.6" />
      <Path d="M9.2 12h5.6" />
      <Path d="M9.2 15.6h3.2" />
    </>
  ),
};


export function Icon({ name, size = 22, color = '#0B1F2A', strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={0} y={0} width={24} height={24} fill="transparent" />
      <Svg fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {glyphs[name]}
      </Svg>
    </Svg>
  );
}
