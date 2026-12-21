/**
 * BitRaiz — Ilustrações por área.
 *
 * SVG inline desenhado a traço, estilo terminal/editorial. Cada ilustração
 * recebe a cor da marca da área via `color` (herdada de `currentColor`)
 * para não haver ficheiros externos nem pedidos de rede extra.
 */

import type { SVGProps } from "react";

type IllustrationProps = SVGProps<SVGSVGElement> & {
  color?: string;
  size?: number | string;
};

export function WikiIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6" y="10" width="26" height="44" rx="4" />
      <rect x="32" y="10" width="26" height="44" rx="4" />
      <path d="M32 14h30" />
      <path d="M32 24h30" />
      <path d="M32 34h30" />
      <path d="M32 44h30" />
      <path d="M32 54h30" />
    </svg>
  );
}

export function ResourcesIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 18h10v4H8z" />
      <path d="M20 18h36v4H20z" />
      <path d="M8 18v38" />
      <path d="M8 56h48" />
      <path d="M56 18v38" />
      <rect x="18" y="32" width="12" height="12" rx="2" />
      <rect x="34" y="32" width="12" height="12" rx="2" />
      <rect x="26" y="48" width="12" height="6" rx="2" />
    </svg>
  );
}

export function LabsIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 14h24v36H20z" />
      <path d="M20 14h24" />
      <path d="M32 14v8" />
      <path d="M26 22h12" />
      <circle cx="32" cy="34" r="6" />
      <path d="M32 40v10" />
      <path d="M28 50h8" />
    </svg>
  );
}

export function ProjectsIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 20h32v32H16z" />
      <path d="M16 20l16 16" />
      <path d="M48 20l-16 16" />
      <path d="M32 36l-16-16" />
      <path d="M32 36l16 16" />
      <circle cx="32" cy="32" r="3" />
      <path d="M16 52h32" />
    </svg>
  );
}

export function ForumIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 18c0-4 4-4 4-4h8c4 0 4 4 4 4v8c0 4-4 4-4 4h-8c-4 0-4-4-4-4z" />
      <path d="M32 18c0-4 4-4 4-4h8c4 0 4 4 4 4v8c0 4-4 4-4 4h-8c-4 0-4-4-4-4z" />
      <path d="M20 34c0-4 4-4 4-4h8c4 0 4 4 4 4v8c0 4-4 4-4 4h-8c-4 0-4-4-4-4z" />
      <path d="M20 42c0-4 4-4 4-4h8c4 0 4 4 4 4v8c0 4-4 4-4 4h-8c-4 0-4-4-4-4z" />
    </svg>
  );
}

export function SpacesIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="10" y="14" width="20" height="36" rx="2" />
      <rect x="34" y="14" width="20" height="36" rx="2" />
      <path d="M20 14v8" />
      <path d="M44 14v8" />
      <circle cx="20" cy="30" r="4" />
      <circle cx="44" cy="30" r="4" />
      <path d="M20 46h24" />
    </svg>
  );
}

export function PersonalIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="32" cy="20" r="8" />
      <path d="M24 28c0-8 8-12 8-12s8 4 8 12" />
      <path d="M32 20v28" />
      <path d="M22 48h20" />
      <path d="M20 40c0 4 4 4 4 4s4 0 4-4" />
      <path d="M40 40c0 4 -4 4 -4 4s-4 0 -4-4" />
    </svg>
  );
}

export function BlogsIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="10" y="12" width="44" height="40" rx="4" />
      <path d="M16 20h32" />
      <path d="M16 28h24" />
      <path d="M16 36h20" />
      <path d="M16 44h28" />
      <path d="M20 52h24" />
      <path d="M28 60h8" />
      <path d="M14 14h8" />
      <path d="M42 14h8" />
    </svg>
  );
}

export function ReviewsIllustration({
  color = "currentColor",
  size = 64,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="14" y="14" width="36" height="36" rx="4" />
      <circle cx="32" cy="20" r="6" />
      <path d="M28 22l-2 2 4 4" />
      <path d="M18 30h8" />
      <path d="M18 38h10" />
      <path d="M18 46h14" />
      <path d="M38 30v8" />
      <path d="M38 38l4-4" />
      <path d="M50 20l-4 4-4-4" />
    </svg>
  );
}

export function HeroIllustration({
  color = "currentColor",
  size = 640,
  ...props
}: IllustrationProps) {
  return (
    <svg
      {...props}
      width={size as number}
      height={(size as number) / 2}
      viewBox="0 0 640 320"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Terminal window */}
      <rect x="40" y="40" width="260" height="240" rx="8" />
      <rect x="40" y="40" width="260" height="32" rx="8" />
      <circle cx="64" cy="56" r="4" fill="#ef4444" />
      <circle cx="80" cy="56" r="4" fill="#f59e0b" />
      <circle cx="96" cy="56" r="4" fill="#22c55e" />
      <path d="M64 88h180" />
      <path d="M64 112h160" />
      <path d="M64 136h120" />
      <path d="M64 160h200" />
      <path d="M64 184h140" />
      <path d="M64 208h180" />

      {/* Editorial page */}
      <rect x="340" y="40" width="260" height="240" rx="8" />
      <path d="M364 80h200" />
      <path d="M364 104h160" />
      <path d="M364 128h200" />
      <path d="M364 152h140" />
      <path d="M364 176h200" />
      <path d="M364 200h160" />
      <path d="M364 224h200" />
      <circle cx="380" cy="260" r="12" fill="#22d3ee" />
      <path d="M380 274h4" />
      <path d="M386 268l-6 12" />
    </svg>
  );
}
