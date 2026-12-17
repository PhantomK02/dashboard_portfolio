import { useState } from 'react';
import { motion, transform, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react';
import { LiquidMetal } from '@paper-design/shaders-react';
import { ShaderSafeBoundary } from './TarsCore3D';

/**
 * The core's liquid chrome interior, fixed behind the whole page. It fades in
 * as the opening dive reaches the core and stays from there on, slower than in
 * the dive and under a dark veil so every section stays readable.
 */
export function ChromeBackdrop({ heroProgress }: { heroProgress: MotionValue<number> }) {
  const [mounted, setMounted] = useState(false);
  useMotionValueEvent(heroProgress, 'change', (v) => {
    const next = v > 0.28;
    setMounted((prev) => (prev === next ? prev : next));
  });
  const opacity = useTransform(heroProgress, (v) => transform(v, [0.42, 0.62], [0, 1]));

  return (
    <motion.div aria-hidden style={{ opacity }} className="pointer-events-none fixed inset-0 z-0">
      {mounted && (
        <ShaderSafeBoundary fallback={null}>
          <LiquidMetal
            style={{ width: '100%', height: '100%' }}
            shape="none"
            scale={1.6}
            colorBack="#020a10"
            colorTint="#48e5d4"
            repetition={2.2}
            softness={0.42}
            shiftRed={0.3}
            shiftBlue={-0.36}
            distortion={0.22}
            contour={0.5}
            angle={32}
            speed={0.14}
          />
        </ShaderSafeBoundary>
      )}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 62% at 50% 50%, rgba(3,7,13,0.9) 0%, rgba(3,7,13,0.82) 50%, rgba(3,7,13,0.55) 100%)',
        }}
      />
    </motion.div>
  );
}
