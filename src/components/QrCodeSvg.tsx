import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

/**
 * Deterministic SVG QR-style matrix generated locally for simulated share links
 * (zero network dependency, crisp at any DPI).
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 128, label }) => {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderCell = (r: number, c: number) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: { r: number; c: number }[] = [];
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      if (isFinder(r, c)) {
        if (finderCell(r, c)) cells.push({ r, c });
      } else {
        const bit = ((hash ^ (r * 31 + c * 17)) >>> ((r + c) % 16)) & 1;
        if (bit === 1) cells.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      role="img"
      aria-label={label ?? `QR code for ${value}`}
      className="rounded border border-[#D9E0E3] bg-white p-2"
    >
      <rect width={grid} height={grid} fill="#FFFFFF" />
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c}
          y={cell.r}
          width={1}
          height={1}
          fill="#101820"
        />
      ))}
    </svg>
  );
};
