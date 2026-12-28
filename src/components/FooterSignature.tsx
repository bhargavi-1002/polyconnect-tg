'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const TARGET_NAME = 'Bhargavi';
const SYMBOLS = '@#$%&*+?/~^=<>';
const DURATION_MS = 1500;
const REPEAT_MS = 5000;

export function FooterSignature() {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const isVisibleRef = useRef(false);

  const [reducedMotion] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    }
    return false;
  });
  const [displayText, setDisplayText] = useState(TARGET_NAME);

  const runScramble = useCallback(() => {
    if (reducedMotion) {
      setDisplayText(TARGET_NAME);
      return;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const start = performance.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const progress = Math.min(1, elapsed / DURATION_MS);
      const lockedCount = Math.floor(progress * TARGET_NAME.length);

      let next = '';
      for (let i = 0; i < TARGET_NAME.length; i++) {
        if (i < lockedCount) {
          next += TARGET_NAME[i];
        } else {
          next += SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
        }
      }
      setDisplayText(next);

      if (progress >= 1) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDisplayText(TARGET_NAME);
      }
    }, 45);
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const startRepeat = () => {
      if (intervalRef.current !== null) return;
      runScramble();
      intervalRef.current = window.setInterval(() => {
        if (isVisibleRef.current && document.visibilityState === 'visible') {
          runScramble();
        }
      }, REPEAT_MS);
    };

    const stopRepeat = () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        isVisibleRef.current = visible;
        if (visible) {
          startRepeat();
        } else {
          stopRepeat();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      stopRepeat();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [reducedMotion, runScramble]);

  return (
    <p
      ref={containerRef}
      onMouseEnter={runScramble}
      onClick={runScramble}
      className="flex justify-center items-center gap-1.5 font-[family-name:var(--font-jetbrains-mono)] text-xs select-none cursor-default"
    >
      <span className="sr-only">Built by Bhargavi</span>
      <span aria-hidden="true" className="text-slate-500 dark:text-slate-400">
        built_by
      </span>
      <span
        aria-hidden="true"
        className="inline-block bg-[#0b0f14] border border-indigo-500/35 shadow-[0_0_12px_rgba(99,102,241,0.22)] rounded-md px-2.5 py-0.5 w-[11ch] text-left whitespace-nowrap font-semibold"
      >
        <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
          {displayText}
        </span>
        <span className="text-cyan-400">_</span>
      </span>
    </p>
  );
}
