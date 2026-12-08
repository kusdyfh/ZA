'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Shows full-size content (a paper-sized invoice) shrunk to fit the width
 * of its box, never enlarged. The box takes the shrunk height, so nothing
 * below it overlaps.
 */
export function ScaledPreview({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;
    const measure = () => {
      const naturalWidth = content.scrollWidth;
      const scale =
        naturalWidth > 0 ? Math.min(1, frame.clientWidth / naturalWidth) : 1;
      setSize({ scale, height: content.scrollHeight * scale });
    };
    measure();
    // jsdom (unit tests) has no ResizeObserver.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      role="img"
      aria-label={label}
      className="relative overflow-hidden"
      style={{ height: size.height || undefined }}
    >
      {/* Centred, and shrunk around its top centre — the same in both reading directions. */}
      <div
        ref={contentRef}
        className="absolute left-1/2 top-0 w-max"
        style={{
          transform: `translateX(-50%) scale(${size.scale})`,
          transformOrigin: 'top center',
        }}
      >
        {children}
      </div>
    </div>
  );
}
