import type { CSSProperties } from 'react';

export interface ValtierIconProps {
  size?: number;
  active?: boolean;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
  color?: string;
}

const baseProps = (size: number, className?: string, style?: CSSProperties, color?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className,
  style: color ? { color, ...style } : style,
  'aria-hidden': true as const,
});

const duotoneOpacity = (active?: boolean) => (active ? 0.28 : 0.16);

/* -------------------------------------------------------------------------- */
/* BESPOKE VALTIER SWISS CREST MONOGRAM                                       */
/* -------------------------------------------------------------------------- */
export function ValtierMonogram({
  size = 20,
  className,
  style,
  variant = 'solid',
}: {
  size?: number;
  className?: string;
  style?: CSSProperties;
  variant?: 'solid' | 'etched' | 'crest';
}) {
  if (variant === 'crest') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        style={style}
        aria-hidden="true"
      >
        <path
          d="M16 2.5L28 8.2V17.4C28 23.6 22.8 27.9 16 29.8C9.2 27.9 4 23.6 4 17.4V8.2L16 2.5Z"
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M10.4 10.6L16 22.4L21.6 10.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13.6 10.6L16 15.8L18.4 10.6"
          fill="currentColor"
          fillOpacity="0.32"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Left architectural facet */}
      <path
        d="M3.5 5.2L10.6 20H13.4L6.8 5.2H3.5Z"
        fill="currentColor"
        fillOpacity={variant === 'etched' ? 0.92 : 1}
      />
      {/* Right translucent crystal facet */}
      <path
        d="M20.5 5.2L13.4 20H10.6L17.2 5.2H20.5Z"
        fill="currentColor"
        fillOpacity={variant === 'etched' ? 0.44 : 0.42}
      />
      {/* Top diamond crown accent */}
      <path
        d="M12 4.2L14.2 7.4L12 10.6L9.8 7.4L12 4.2Z"
        fill="currentColor"
        fillOpacity={variant === 'etched' ? 0.72 : 0.85}
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* DUOTONE FINANCIAL ICON LIBRARY (24x24 OPTICAL SWISS GRID)                  */
/* -------------------------------------------------------------------------- */

export function IconProfile({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="8.2" r="3.8" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M5.2 19.6C5.6 16.2 8.4 14.3 12 14.3C15.6 14.3 18.4 16.2 18.8 19.6"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
      />
      <path
        d="M5.2 19.6C5.6 16.2 8.4 14.3 12 14.3C15.6 14.3 18.4 16.2 18.8 19.6"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconSearch({ size = 18, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="10.8" cy="10.8" r="6.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M15.8 15.8L20 20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconBell({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M6.4 10.4C6.4 7.2 8.9 4.7 12 4.7C15.1 4.7 17.6 7.2 17.6 10.4V13.8C17.6 14.9 18.1 15.9 19 16.6H5C5.9 15.9 6.4 14.9 6.4 13.8V10.4Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M9.6 19.2C10.1 20.1 11 20.6 12 20.6C13 20.6 13.9 20.1 14.4 19.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M12 3.2V4.6" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconCard({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect
        x="2.8"
        y="5.2"
        width="18.4"
        height="13.6"
        rx="3.2"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path d="M3.2 9.6H20.8" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="6.2" y="13.2" width="4.4" height="2.2" rx="0.8" fill="currentColor" fillOpacity="0.65" />
      <path d="M15.2 14.3H17.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconEye({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M2.6 12C4.5 8.1 8 6 12 6C16 6 19.5 8.1 21.4 12C19.5 15.9 16 18 12 18C8 18 4.5 15.9 2.6 12Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

export function IconEyeOff({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M4.2 12C5.8 8.9 8.6 7 12 7C15.4 7 18.2 8.9 19.8 12C18.2 15.1 15.4 17 12 17C8.6 17 5.8 15.1 4.2 12Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
      />
      <path
        d="M9.9 6.3C10.6 6.1 11.3 6 12 6C16 6 19.5 8.1 21.4 12C20.5 13.8 19.2 15.2 17.6 16.2M6.2 7.9C4.7 8.9 3.4 10.3 2.6 12C4.5 15.9 8 18 12 18C13.3 18 14.5 17.8 15.7 17.3"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path d="M3.6 3.6L20.4 20.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconPlus({ size = 20, active, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity={duotoneOpacity(active)} />
      <path d="M12 7.2V16.8M7.2 12H16.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconTransfer({ size = 20, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="3" y="4.5" width="18" height="15" rx="4.5" fill="currentColor" fillOpacity={duotoneOpacity(active)} />
      <path d="M7 9H17.2M17.2 9L14.2 6M17.2 9L14.2 12" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 15H6.8M6.8 15L9.8 12M6.8 15L9.8 18" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconDetails({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="4" y="4" width="16" height="16" rx="3.5" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M8.2 9H15.8M8.2 12.5H15.8M8.2 16H12.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconMore({ size = 20, active, className, style, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="4" y="4" width="6.8" height="6.8" rx="2" fill="currentColor" fillOpacity={active ? 0.35 : 0.22} stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.2" y="4" width="6.8" height="6.8" rx="2" fill="currentColor" fillOpacity={active ? 0.24 : 0.14} stroke="currentColor" strokeWidth="1.6" />
      <rect x="4" y="13.2" width="6.8" height="6.8" rx="2" fill="currentColor" fillOpacity={active ? 0.24 : 0.14} stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="2" fill="currentColor" fillOpacity={active ? 0.42 : 0.28} stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function IconHome({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M4.2 10.6L12 4.2L19.8 10.6V18.4C19.8 19.3 19.1 20 18.2 20H5.8C4.9 20 4.2 19.3 4.2 18.4V10.6Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M9.6 20V14.4C9.6 13.7 10.2 13.1 10.9 13.1H13.1C13.8 13.1 14.4 13.7 14.4 14.4V20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconTrend({ size = 20, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M4 17.5L9.2 12.2L13 15.2L19.8 7.5V19H4V17.5Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
      />
      <path d="M4 16.8L9.2 11.6L13 14.6L19.6 7.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.2 7.4H19.6V11.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCrypto({ size = 20, active, className, style, strokeWidth = 1.65, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M9.6 7.8H13.1C14.3 7.8 15.2 8.5 15.2 9.6C15.2 10.7 14.3 11.5 13.1 11.5H9.6M9.6 11.5H13.6C14.9 11.5 15.8 12.3 15.8 13.5C15.8 14.8 14.8 15.6 13.5 15.6H9.6M9.6 7.8V15.6M11.6 6.2V7.8M11.6 15.6V17.4M13.6 6.2V7.8M13.6 15.6V17.4"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconVault({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M3.5 9.2L12 4.2L20.5 9.2H3.5Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <rect x="5.2" y="9.2" width="13.6" height="8.6" fill="currentColor" fillOpacity={active ? 0.14 : 0.08} />
      <path d="M6.4 9.5V17.6M10.1 9.5V17.6M13.9 9.5V17.6M17.6 9.5V17.6M3.5 17.8H20.5M2.8 20.2H21.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconWallet({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect
        x="3.2"
        y="6.2"
        width="17.6"
        height="12.8"
        rx="3.2"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path d="M6 6.2V5.3C6 4.3 6.8 3.6 7.8 3.7L17.2 4.9C18 5 18.6 5.5 18.8 6.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="M15.4 10.6H20.8V14.6H15.4C14.3 14.6 13.4 13.7 13.4 12.6C13.4 11.5 14.3 10.6 15.4 10.6Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} />
      <circle cx="15.8" cy="12.6" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function IconCoins({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <ellipse cx="9.6" cy="7.6" rx="5.6" ry="2.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M4 7.6V14.8C4 16.2 6.5 17.4 9.6 17.4C12.7 17.4 15.2 16.2 15.2 14.8V7.6" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M4 11.2C4 12.6 6.5 13.8 9.6 13.8C12.7 13.8 15.2 12.6 15.2 11.2" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M15.2 10.6C18 10.8 20 11.8 20 13.1V17.4C20 18.7 17.7 19.7 14.8 19.7C13.3 19.7 11.9 19.4 11 18.9" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconLink({ size = 20, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="3.2" y="8" width="10.2" height="8" rx="4" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="10.6" y="8" width="10.2" height="8" rx="4" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

export function IconShield({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M12 3.2L19.2 6.2V11.8C19.2 16.5 16.1 19.7 12 21C7.9 19.7 4.8 16.5 4.8 11.8V6.2L12 3.2Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M9.1 12.2L11.1 14.2L15.1 9.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconClock({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M12 7.5V12.2L15.2 14.1" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconHelp({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M9.6 9.4C9.9 8.1 10.9 7.3 12.2 7.3C13.6 7.3 14.6 8.2 14.6 9.4C14.6 10.6 13.7 11.1 12.7 11.7C12.2 12 12 12.4 12 13.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="0.95" fill="currentColor" />
    </svg>
  );
}

export function IconHeadset({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M4.5 13V11.5C4.5 7.4 7.9 4 12 4C16.1 4 19.5 7.4 19.5 11.5V13" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <rect x="3.5" y="12.2" width="3.8" height="6" rx="1.9" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="16.7" y="12.2" width="3.8" height="6" rx="1.9" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M18.6 18.2C18.2 19.8 16.5 20.6 14 20.6H12.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconSettings({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="3.4" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M12 3.5V5.5M12 18.5V20.5M4.6 7.8L6.4 8.8M17.6 15.2L19.4 16.2M4.6 16.2L6.4 15.2M17.6 8.8L19.4 7.8"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="6.8" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="3.2 3.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconSun({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path
        d="M12 3.2V5.2M12 18.8V20.8M3.2 12H5.2M18.8 12H20.8M5.8 5.8L7.2 7.2M16.8 16.8L18.2 18.2M18.2 5.8L16.8 7.2M7.2 16.8L5.8 18.2"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconMoon({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M19.5 14.3A7.8 7.8 0 0 1 9.7 4.5A7.8 7.8 0 1 0 19.5 14.3Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSignOut({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M13 4.5H7.4C5.8 4.5 4.5 5.8 4.5 7.4V16.6C4.5 18.2 5.8 19.5 7.4 19.5H13"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path d="M10.5 12H19.6M19.6 12L16.6 9M19.6 12L16.6 15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSend({ size = 18, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M20.2 3.8L13.8 20.2L10.6 13.4L3.8 10.2L20.2 3.8Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M20.2 3.8L10.6 13.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconWire({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.4" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M3.8 12H20.2" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

export function IconDocument({ size = 20, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path
        d="M6.2 3.6H14L18.4 8V18.4C18.4 19.5 17.5 20.4 16.4 20.4H6.2C5.1 20.4 4.2 19.5 4.2 18.4V5.6C4.2 4.5 5.1 3.6 6.2 3.6Z"
        fill="currentColor"
        fillOpacity={duotoneOpacity(active)}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M13.6 3.8V8.4H18.2M8 12.2H14.8M8 15.8H12.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconDownload({ size = 18, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="4" y="15.2" width="16" height="4.8" rx="2" fill="currentColor" fillOpacity={duotoneOpacity(active)} />
      <path d="M12 4.2V14.6M12 14.6L8.2 10.8M12 14.6L15.8 10.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 16.2V18C4.5 19.1 5.4 20 6.5 20H17.5C18.6 20 19.5 19.1 19.5 18V16.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconCopy({ size = 15, active, className, style, strokeWidth = 1.75, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="8.2" y="8.2" width="11.6" height="11.6" rx="2.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M15.8 8.2V6.4C15.8 5.2 14.8 4.2 13.6 4.2H6.4C5.2 4.2 4.2 5.2 4.2 6.4V13.6C4.2 14.8 5.2 15.8 6.4 15.8H8.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconCheck({ size = 16, className, style, strokeWidth = 2.1, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M5.2 12.6L9.6 17L18.8 7.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCheckDouble({ size = 18, className, style, strokeWidth = 1.85, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M3.2 12.8L7.2 16.8L15.8 7.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.4 16.8L12.2 18.2L20.8 9" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconClose({ size = 16, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M6.4 6.4L17.6 17.6M17.6 6.4L6.4 17.6" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconArrowLeft({ size = 18, className, style, strokeWidth = 1.85, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M18.8 12H5.6M5.6 12L11.2 6.4M5.6 12L11.2 17.6" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArrowUp({ size = 19, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M12 18.8V5.6M12 5.6L6.8 10.8M12 5.6L17.2 10.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArrowDown({ size = 19, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M12 5.2V18.4M12 18.4L6.8 13.2M12 18.4L17.2 13.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArrowUpRight({ size = 16, className, style, strokeWidth = 2, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M7.2 16.8L16.8 7.2M9 7.2H16.8V15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArrowDownLeft({ size = 16, className, style, strokeWidth = 2, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M16.8 7.2L7.2 16.8M15 16.8H7.2V9" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChevronRight({ size = 16, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M9.2 6.2L15 12L9.2 17.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChevronDown({ size = 16, className, style, strokeWidth = 1.9, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <path d="M6.2 9.2L12 15L17.8 9.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconKey({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="8.6" cy="12" r="4.2" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M12.8 12H20.4M17.2 12V15.2M20 12V14.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function IconLock({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="5" y="10.4" width="14" height="9.8" rx="3" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M8.2 10.4V7.8C8.2 5.7 9.9 4 12 4C14.1 4 15.8 5.7 15.8 7.8V10.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <circle cx="12" cy="15.2" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function IconMail({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <rect x="3.2" y="5.4" width="17.6" height="13.2" rx="3" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M4.6 7.4L12 12.8L19.4 7.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconGlobe({ size = 18, active, className, style, strokeWidth = 1.7, color }: ValtierIconProps) {
  return (
    <svg {...baseProps(size, className, style, color)}>
      <circle cx="12" cy="12" r="8.6" fill="currentColor" fillOpacity={duotoneOpacity(active)} stroke="currentColor" strokeWidth={strokeWidth} />
      <ellipse cx="12" cy="12" rx="3.9" ry="8.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M3.8 9.2H20.2M3.8 14.8H20.2" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}
