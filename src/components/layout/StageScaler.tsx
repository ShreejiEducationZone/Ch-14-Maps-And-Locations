import React, { useEffect, useRef, useState } from 'react';

export const STAGE_W = 1280;
export const STAGE_H = 740;

export const StageScaler: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: STAGE_W, h: STAGE_H });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setSize({
        w: Math.max(240, rect.width),
        h: Math.max(180, rect.height),
      });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const needsScale = size.w < 980 || size.h < 560;
  const scale = needsScale ? Math.max(0.2, Math.min(size.w / STAGE_W, size.h / STAGE_H, 1)) : 1;
  const logicalW = needsScale ? size.w / scale : size.w;
  const logicalH = needsScale ? size.h / scale : size.h;

  return (
    <div
      ref={hostRef}
      className={`relative w-full h-full overflow-hidden ${className}`}
    >
      <div
        className={needsScale ? 'relative overflow-hidden' : 'relative w-full h-full'}
        style={
          needsScale
            ? { width: size.w, height: size.h }
            : undefined
        }
      >
        <div
          style={
            needsScale
              ? {
                  width: logicalW,
                  height: logicalH,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }
              : undefined
          }
          className={
            needsScale
              ? 'absolute top-0 left-0 px-2.5 pt-1.5 pb-1 flex flex-col overflow-hidden'
              : 'w-full h-full px-2.5 pt-1.5 pb-1 flex flex-col overflow-hidden'
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
};
