"use client";

import { useEffect, useRef } from "react";

const TRAIL_LENGTH = 16;
const COLORS = ["#00D4FF", "#7B4FFF", "#FF6B9D", "#FFB347"];
/** Class on <html> that lets globals.css hide the native cursor. */
const ACTIVE_CLASS = "custom-cursor-active";
/** Over these the native cursor (I-beam etc.) is more useful than ours. */
const NATIVE_CURSOR_SELECTOR =
  "input, textarea, select, [contenteditable=''], [contenteditable='true'], iframe";

interface TrailPoint {
  x: number;
  y: number;
  age: number;
  color: string;
}

/**
 * Canvas "galaxy" cursor, as a progressive enhancement.
 *
 * The native cursor is never hidden by default. It is hidden only while this
 * component is actually drawing, i.e. after a real mouse `pointermove` on a
 * fine, hover-capable pointer with motion allowed. Any of these hand the
 * native cursor back: the pointer leaving the window, the tab/window losing
 * focus or being hidden, touch or pen input, a media-query change, a draw
 * error, or unmount.
 */
export function GalaxyCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const supported = () => fineQuery.matches && !motionQuery.matches;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const root = document.documentElement;
    let trail: TrailPoint[] = [];
    let mouse = { x: 0, y: 0 };
    let interactive = false;
    let overNative = false;
    let active = false;
    let raf = 0;
    let broken = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Setting width/height resets the context transform, so scale is not cumulative.
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const clear = () => ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const deactivate = () => {
      if (!active) return;
      active = false;
      root.classList.remove(ACTIVE_CLASS);
      cancelAnimationFrame(raf);
      raf = 0;
      trail = [];
      clear();
    };

    const draw = () => {
      try {
        clear();
        if (overNative) {
          // Native cursor shows over text fields (see globals.css); draw nothing.
          trail = [];
          raf = requestAnimationFrame(draw);
          return;
        }

        const colorIndex = Math.floor(Date.now() / 220) % COLORS.length;
        trail.unshift({ x: mouse.x, y: mouse.y, age: 0, color: COLORS[colorIndex] });
        if (trail.length > TRAIL_LENGTH) trail.length = TRAIL_LENGTH;

        trail.forEach((p, i) => {
          const progress = i / TRAIL_LENGTH;
          const size = Math.max(0.4, 7 * (1 - progress));
          const opacity = (1 - progress) * 0.85;
          const alphaHex = Math.floor(opacity * 255).toString(16).padStart(2, "0");

          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${alphaHex}`;
          ctx.fill();

          if (i < 4) {
            ctx.shadowBlur = 14;
            ctx.shadowColor = p.color;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        });

        const coreRadius = interactive ? 10 : 4;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, coreRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowBlur = interactive ? 20 : 8;
        ctx.shadowColor = COLORS[colorIndex];
        ctx.fill();
        ctx.shadowBlur = 0;

        if (interactive) {
          ctx.beginPath();
          ctx.arc(mouse.x, mouse.y, 22, 0, Math.PI * 2);
          ctx.strokeStyle = `${COLORS[colorIndex]}66`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        raf = requestAnimationFrame(draw);
      } catch (err) {
        // Never leave the visitor without a cursor.
        broken = true;
        deactivate();
        console.error("[GalaxyCursor] disabled after draw error", err);
      }
    };

    const activate = () => {
      if (active || broken || !supported()) return;
      active = true;
      trail = [];
      root.classList.add(ACTIVE_CLASS);
      raf = requestAnimationFrame(draw);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        deactivate();
        return;
      }
      mouse = { x: e.clientX, y: e.clientY };
      const t = e.target instanceof Element ? e.target : null;
      overNative = t?.closest(NATIVE_CURSOR_SELECTOR) != null;
      interactive =
        t?.closest("a, button, [role='button'], [data-cursor='hover']") != null;
      activate();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") deactivate();
    };

    // Pointer left the document (into browser chrome, another window, etc.).
    const onPointerOut = (e: PointerEvent) => {
      if (!e.relatedTarget) deactivate();
    };

    const onVisibility = () => {
      if (document.visibilityState !== "visible") deactivate();
    };

    const onMediaChange = () => {
      if (!supported()) deactivate();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerout", onPointerOut);
    document.documentElement.addEventListener("mouseleave", deactivate);
    window.addEventListener("blur", deactivate);
    window.addEventListener("pagehide", deactivate);
    document.addEventListener("visibilitychange", onVisibility);
    fineQuery.addEventListener("change", onMediaChange);
    motionQuery.addEventListener("change", onMediaChange);

    return () => {
      deactivate();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerout", onPointerOut);
      document.documentElement.removeEventListener("mouseleave", deactivate);
      window.removeEventListener("blur", deactivate);
      window.removeEventListener("pagehide", deactivate);
      document.removeEventListener("visibilitychange", onVisibility);
      fineQuery.removeEventListener("change", onMediaChange);
      motionQuery.removeEventListener("change", onMediaChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9999,
        mixBlendMode: "screen",
      }}
    />
  );
}
