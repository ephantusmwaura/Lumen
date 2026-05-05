"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const [phase, setPhase] = useState<"enter" | "split" | "exit">("enter");

  // Ref pattern: keeps onComplete always current without making it a
  // useEffect dependency — prevents timer resets if parent re-renders.
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("split"), 1400);
    const t2 = setTimeout(() => setPhase("exit"), 5200);
    const t3 = setTimeout(() => onCompleteRef.current(), 6000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []); // empty — runs exactly once on mount, never resets

  const isSplit = phase === "split" || phase === "exit";

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: phase === "exit" ? 0 : 1 }}
      transition={{ duration: 0.7, ease: "easeInOut" }}
      // overflow-hidden prevents scrollbar flash from off-screen text (x: 900)
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white overflow-hidden"
    >

      {/* ── Ambient glow behind logo ─────────────────────────────────────────
          Uses inset-0 + m-auto so absolute centering is explicit, not reliant
          on flex context (which the glow is not a flex child of).             */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{
          opacity: isSplit ? 0 : 0.18,
          scale: isSplit ? 1.5 : 1,
        }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute inset-0 m-auto w-72 h-72 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(0,0,0,0.12) 0%, transparent 70%)",
        }}
      />

      {/* ── Main stage ───────────────────────────────────────────────────────
          The logo is a normal flex child, so justify-center puts its midpoint
          exactly at the container center.

          Geometry when isSplit:
            Logo  w-40 = 160 px → half = 80 px
            x: -80 → logo right edge lands at container center (0)
            Text  absolute left-1/2 → left edge starts at container center
            x: 20 → left edge = center + 20 px  →  gap = 20 px              */}
      <div className="relative flex items-center justify-center w-full max-w-5xl h-64">

        {/* Logo */}
        <motion.div
          initial={{ y: -560, opacity: 0, scale: 0.55 }}
          animate={{
            y: 0,
            opacity: 1,
            scale: 1,
            x: isSplit ? -80 : 0,
          }}
          transition={{
            y: { type: "spring", stiffness: 48, damping: 14 },
            x: { type: "spring", stiffness: 38, damping: 20 },
            opacity: { duration: 0.45 },
            scale: { type: "spring", stiffness: 48, damping: 14 },
          }}
          className="relative w-40 h-40 flex-shrink-0 z-20"
        >
          <img
            src="logo.png"
            alt="Lumen Logo"
            className="w-full h-full object-contain"
          />
        </motion.div>

        {/* Text
            - initial blur lives in `style` (not `initial`) so Framer Motion
              can interpolate it correctly across all versions               */}
        <motion.div
          initial={{ opacity: 0, x: 900 }}
          style={{ filter: "blur(12px)" }}
          animate={{
            opacity: isSplit ? 1 : 0,
            x: isSplit ? 20 : 900,
            filter: isSplit ? "blur(0px)" : "blur(12px)",
          }}
          transition={{
            type: "spring",
            stiffness: 42,
            damping: 16,
            opacity: { duration: 0.25 },
            filter: { duration: 0.5 },
          }}
          className="absolute left-1/2 flex flex-col items-start pointer-events-none"
        >
          <h1
            className="text-7xl font-black text-zinc-900 leading-none uppercase"
            style={{ letterSpacing: "-0.04em" }}
          >
            LUMEN
          </h1>

          <div className="flex items-center gap-2.5 mt-3">
            {/* Decorative dash — scales in after text lands */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: isSplit ? 1 : 0 }}
              transition={{ delay: 0.3, duration: 0.4, ease: "easeOut" }}
              className="h-px w-5 bg-zinc-400 origin-left"
            />
            <p className="text-[11px] font-medium tracking-[0.45em] text-zinc-400 uppercase whitespace-nowrap">
              Intelligent Workforce
            </p>
          </div>
        </motion.div>

        {/* Vertical separator between logo and text
            x offset via Framer Motion's own `style.x` — never Tailwind
            transforms, which Framer Motion would silently overwrite           */}
        <motion.div
          initial={{ opacity: 0, scaleY: 0 }}
          animate={{
            opacity: isSplit ? 0.12 : 0,
            scaleY: isSplit ? 1 : 0,
          }}
          transition={{ delay: 0.45, duration: 0.35, ease: "easeOut" }}
          className="absolute left-1/2 h-14 w-px bg-zinc-900 origin-center"
          style={{ x: -0.5 }}
        />
      </div>

      {/* ── Loading bar ──────────────────────────────────────────────────────
          translateX instead of width avoids layout reflow and is GPU-composited */}
      <div className="absolute bottom-24 w-64 h-px bg-zinc-100 overflow-hidden">
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "0%" }}
          transition={{
            duration: 3.8,
            ease: [0.22, 0.1, 0.28, 1],
            delay: 0.7,
          }}
          className="w-full h-full bg-zinc-800"
        />
      </div>

      {/* ── Footer label ─────────────────────────────────────────────────── */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-10 text-[9px] tracking-[0.65em] font-semibold text-zinc-500 uppercase"
      >
        Workforce Intelligence Platform
      </motion.p>

    </motion.div>
  );
}