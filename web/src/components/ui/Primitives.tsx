import React from 'react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ============================================================================
 * AnimatedBeam: SVG connector with a pulse travelling along the path
 * ========================================================================== */
export function AnimatedBeam({
  d,
  active = true,
  color = '#48e5d4',
  duration = 2.1,
}: {
  d: string;
  active?: boolean;
  color?: string;
  duration?: number;
}) {
  const gradId = React.useId();
  return (
    <>
      <path d={d} stroke="rgba(180,235,235,0.13)" strokeWidth="1.5" fill="none" />
      {active && (
        <motion.path
          d={d}
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0.28, pathOffset: 0 }}
          animate={{ pathOffset: [0, 1] }}
          transition={{ duration, repeat: Infinity, ease: 'linear' }}
        />
      )}
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0" />
          <stop offset="50%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor="#b4f5ee" stopOpacity="0" />
        </linearGradient>
      </defs>
    </>
  );
}
