"use client";

import { MotionConfig, motion, useScroll, useSpring } from "motion/react";
import type { ReactNode } from "react";
import { slideUp } from "@/lib/motion-variants";

// Fades a block up as it scrolls into view. With reduced motion on, it only fades:
// Motion drops the movement and keeps the opacity change.
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
    <motion.div
      className={className}
      variants={slideUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
    >
      {children}
    </motion.div>
    </MotionConfig>
  );
}

// Thin bar under the nav that tracks reading progress through the page.
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-16 left-0 right-0 h-0.5 bg-accent origin-left z-30"
      style={{ scaleX }}
    />
  );
}
