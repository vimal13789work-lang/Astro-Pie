import React from 'react';
import {
  AvatarEmblemId,
  PartnerAvatarConfig,
  createDefaultAvatarForName,
  getPaletteById,
  getPartnerInitials,
} from '../lib/partnerAvatarGenerator';

export type PartnerAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface PartnerAvatarProps {
  name: string;
  avatar?: PartnerAvatarConfig;
  size?: PartnerAvatarSize;
  className?: string;
}

const SIZE_CLASS_MAP: Record<PartnerAvatarSize, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-11 h-11 text-xs',
  lg: 'w-14 h-14 text-sm',
  xl: 'w-20 h-20 text-lg',
};

function renderVedicEmblemSvg(
  emblemId: AvatarEmblemId,
  accentHex: string,
  ringHex: string,
  inkHex: string
): React.ReactNode {
  switch (emblemId) {
    case 'lotus':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          {/* Center petal */}
          <path
            d="M32 14 C37 21 37 31 32 38 C27 31 27 21 32 14 Z"
            fill={accentHex}
            fillOpacity="0.88"
          />
          {/* Inner side petals */}
          <path
            d="M32 38 C24 33 20 25 22 18 C27 22 30 29 32 38 Z"
            fill={accentHex}
            fillOpacity="0.62"
          />
          <path
            d="M32 38 C40 33 44 25 42 18 C37 22 34 29 32 38 Z"
            fill={accentHex}
            fillOpacity="0.62"
          />
          {/* Outer petals */}
          <path
            d="M32 40 C21 39 14 33 14 26 C21 28 27 33 32 40 Z"
            fill={inkHex}
            fillOpacity="0.45"
          />
          <path
            d="M32 40 C43 39 50 33 50 26 C43 28 37 33 32 40 Z"
            fill={inkHex}
            fillOpacity="0.45"
          />
          {/* Base water line */}
          <path
            d="M19 44 Q32 48 45 44"
            fill="none"
            stroke={inkHex}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      );

    case 'surya':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const r1 = 12.5;
            const r2 = i % 2 === 0 ? 22 : 18.5;
            return (
              <line
                key={i}
                x1={32 + Math.cos(angle) * r1}
                y1={32 + Math.sin(angle) * r1}
                x2={32 + Math.cos(angle) * r2}
                y2={32 + Math.sin(angle) * r2}
                stroke={accentHex}
                strokeWidth={i % 2 === 0 ? '2' : '1.4'}
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="32" cy="32" r="9.5" fill={accentHex} />
          <circle cx="32" cy="32" r="5" fill="none" stroke="#FAF8F4" strokeWidth="1.2" />
        </g>
      );

    case 'chandra':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          <path
            d="M36 16 A15 15 0 1 0 46 42 A12 12 0 1 1 36 16 Z"
            fill={accentHex}
          />
          <circle cx="42" cy="22" r="2.2" fill={inkHex} />
          <circle cx="46" cy="29" r="1.4" fill={accentHex} fillOpacity="0.7" />
          <circle cx="38" cy="17" r="1.1" fill={accentHex} fillOpacity="0.7" />
        </g>
      );

    case 'mandala':
      return (
        <g>
          <circle cx="32" cy="32" r="23" fill="none" stroke={accentHex} strokeWidth="1.3" strokeOpacity="0.45" />
          <rect
            x="19"
            y="19"
            width="26"
            height="26"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <rect
            x="19"
            y="19"
            width="26"
            height="26"
            fill="none"
            stroke={inkHex}
            strokeWidth="1.5"
            transform="rotate(45 32 32)"
          />
          <circle cx="32" cy="32" r="8" fill={accentHex} fillOpacity="0.18" stroke={accentHex} strokeWidth="1.5" />
          <circle cx="32" cy="32" r="3" fill={accentHex} />
        </g>
      );

    case 'nakshatra':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" strokeDasharray="2 3" />
          <path
            d="M32 11 L36.5 27.5 L53 32 L36.5 36.5 L32 53 L27.5 36.5 L11 32 L27.5 27.5 Z"
            fill={accentHex}
            fillOpacity="0.88"
          />
          <path
            d="M21 21 L32 29 L43 21 L35 32 L43 43 L32 35 L21 43 L29 32 Z"
            fill={inkHex}
            fillOpacity="0.35"
          />
          <circle cx="32" cy="32" r="3.2" fill="#FAF8F4" />
        </g>
      );

    case 'kalash':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          {/* Leaves */}
          <path d="M32 22 C26 17 20 18 19 23 C24 23 28 24 32 25 Z" fill={inkHex} fillOpacity="0.55" />
          <path d="M32 22 C38 17 44 18 45 23 C40 23 36 24 32 25 Z" fill={inkHex} fillOpacity="0.55" />
          {/* Coconut */}
          <ellipse cx="32" cy="21" rx="4.5" ry="5.5" fill={accentHex} fillOpacity="0.75" />
          {/* Neck */}
          <rect x="26" y="25" width="12" height="3.2" rx="1.4" fill={inkHex} />
          {/* Pot body */}
          <path
            d="M25 28.5 C19 32 19 43 26 47 L38 47 C45 43 45 32 39 28.5 Z"
            fill={accentHex}
          />
          <path d="M23 36 Q32 39 41 36" fill="none" stroke="#FAF8F4" strokeWidth="1.4" />
        </g>
      );

    case 'diya':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          {/* Flame */}
          <path
            d="M32 13 C37 20 37.5 26 32 31 C26.5 26 27 20 32 13 Z"
            fill={accentHex}
          />
          <path
            d="M32 19 C34.5 23 34.5 26.5 32 29 C29.5 26.5 29.5 23 32 19 Z"
            fill="#FAF8F4"
            fillOpacity="0.85"
          />
          {/* Lamp bowl */}
          <path
            d="M16 34 C19 43 25 46 32 46 C39 46 45 43 48 34 Q32 38 16 34 Z"
            fill={inkHex}
          />
        </g>
      );

    case 'crest':
    default:
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="none" stroke={ringHex} strokeWidth="1.2" />
          <path
            d="M17 41 L19 24 L26 31 L32 19 L38 31 L45 24 L47 41 Z"
            fill={accentHex}
            stroke={inkHex}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="17" y="42.5" width="30" height="3.2" rx="1.5" fill={inkHex} />
          <circle cx="32" cy="17" r="2" fill={inkHex} />
        </g>
      );
  }
}

function renderProceduralMandalaBackdrop(
  seed: number,
  accentHex: string,
  ringHex: string
): React.ReactNode {
  const family = Math.abs(seed) % 4;
  const spokes = 8 + ((Math.abs(seed) >> 2) % 3) * 4; // 8, 12, or 16
  const rotation = (Math.abs(seed) * 17) % 45;

  return (
    <g>
      {/* Subtle outer frame ring */}
      <circle
        cx="32"
        cy="32"
        r="28.5"
        fill="none"
        stroke={ringHex}
        strokeWidth="1.2"
      />

      {family === 0 && (
        /* Lotus Petal Ring */
        <g transform={`rotate(${rotation} 32 32)`}>
          {Array.from({ length: spokes }).map((_, i) => {
            const deg = (i * 360) / spokes;
            return (
              <ellipse
                key={i}
                cx="32"
                cy="11"
                rx="3.2"
                ry="7"
                fill={accentHex}
                fillOpacity="0.16"
                stroke={accentHex}
                strokeOpacity="0.3"
                strokeWidth="0.8"
                transform={`rotate(${deg} 32 32)`}
              />
            );
          })}
        </g>
      )}

      {family === 1 && (
        /* Concentric Yantra Diamonds */
        <g transform={`rotate(${rotation} 32 32)`}>
          <rect
            x="11"
            y="11"
            width="42"
            height="42"
            fill="none"
            stroke={accentHex}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <rect
            x="11"
            y="11"
            width="42"
            height="42"
            fill="none"
            stroke={accentHex}
            strokeOpacity="0.28"
            strokeWidth="1.2"
            transform="rotate(45 32 32)"
          />
          <rect
            x="16"
            y="16"
            width="32"
            height="32"
            fill={accentHex}
            fillOpacity="0.08"
            stroke={ringHex}
            strokeWidth="1"
            transform="rotate(22.5 32 32)"
          />
        </g>
      )}

      {family === 2 && (
        /* Solar Almanac Ray Dial */
        <g>
          {Array.from({ length: spokes }).map((_, i) => {
            const angle = ((i * 360) / spokes + rotation) * (Math.PI / 180);
            return (
              <line
                key={i}
                x1={32 + Math.cos(angle) * 18}
                y1={32 + Math.sin(angle) * 18}
                x2={32 + Math.cos(angle) * 28}
                y2={32 + Math.sin(angle) * 28}
                stroke={accentHex}
                strokeOpacity={i % 2 === 0 ? '0.42' : '0.2'}
                strokeWidth={i % 2 === 0 ? '1.5' : '1'}
                strokeLinecap="round"
              />
            );
          })}
          <circle
            cx="32"
            cy="32"
            r="22"
            fill="none"
            stroke={ringHex}
            strokeWidth="1"
            strokeDasharray="2 3"
          />
        </g>
      )}

      {family === 3 && (
        /* Nakshatra Constellation Dots & Arcs */
        <g>
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="none"
            stroke={accentHex}
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = ((i * 45 + rotation) * Math.PI) / 180;
            return (
              <circle
                key={i}
                cx={32 + Math.cos(angle) * 24}
                cy={32 + Math.sin(angle) * 24}
                r={i % 2 === 0 ? '2.2' : '1.3'}
                fill={accentHex}
                fillOpacity={i % 2 === 0 ? '0.48' : '0.26'}
              />
            );
          })}
        </g>
      )}

      {/* Clean center medallion for crisp initials */}
      <circle
        cx="32"
        cy="32"
        r="16.5"
        fill="#FFFFFF"
        fillOpacity="0.9"
        stroke={accentHex}
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
    </g>
  );
}

export const PartnerAvatar: React.FC<PartnerAvatarProps> = ({
  name,
  avatar,
  size = 'md',
  className = '',
}) => {
  const resolved = avatar ?? createDefaultAvatarForName(name);
  const palette = getPaletteById(resolved.paletteId);
  const sizeClasses = SIZE_CLASS_MAP[size];

  if (resolved.mode === 'custom-image' && resolved.imageDataUrl) {
    return (
      <span
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-[#E4DDD1] bg-[#FAF8F4] ${sizeClasses} ${className}`}
      >
        <img
          src={resolved.imageDataUrl}
          alt={name || 'साथी अवतार'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  if (resolved.mode === 'emblem') {
    const emblemId: AvatarEmblemId = resolved.emblemId ?? 'lotus';
    return (
      <span
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border ${sizeClasses} ${className}`}
        style={{
          backgroundColor: palette.bgHex,
          borderColor: palette.ringHex,
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="w-full h-full">
          {renderVedicEmblemSvg(
            emblemId,
            palette.accentHex,
            palette.ringHex,
            palette.inkHex
          )}
        </svg>
      </span>
    );
  }

  // Default: procedural generated mandala + crisp akshara initials
  const initials = getPartnerInitials(name);
  const seed = resolved.seed ?? 101;

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border select-none ${sizeClasses} ${className}`}
      style={{
        backgroundColor: palette.bgHex,
        borderColor: palette.ringHex,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        {renderProceduralMandalaBackdrop(seed, palette.accentHex, palette.ringHex)}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-semibold tracking-tight leading-none"
        style={{ color: palette.inkHex }}
      >
        {initials}
      </span>
    </span>
  );
};
