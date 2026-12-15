/**
 * AI-USAGE: generated
 * Tool: Claude Code  Prompt ref: AI_JOURNAL.md#J-C
 * Human review: — — (pending)
 */
"use client";

import { motion, useReducedMotion } from "motion/react";
import type { Mood } from "../../genui/plan";

// Nyu, a round friendly sea turtle ("penyu"), drawn as inline SVG so there are no licence issues (docs/BRIEF.md §7).
// Shapes: flippers, shell, shell pattern, head, eyes, mouth (+ cheeks). Motion: slow idle bob, blink every few
// seconds, pop-in when the mood changes. Reduced-motion users get a still turtle.

const SHELL = "#0F766E";
const SHELL_DARK = "#115E59";
const SKIN = "#5FBFA8";
const SAND = "#F5E6C8";
const INK = "#0F172A";

const LABEL: Record<Mood, string> = {
  calm: "Nyu the sea turtle, feeling calm",
  thinking: "Nyu the sea turtle, thinking",
  alert: "Nyu the sea turtle, on alert",
  celebrate: "Nyu the sea turtle, celebrating",
  sorry: "Nyu the sea turtle, feeling sorry",
};

function Eyes({ mood }: { mood: Mood }) {
  if (mood === "celebrate") {
    // Happy closed arcs.
    return (
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <path d="M46 36 q5 -7 10 0" />
        <path d="M64 36 q5 -7 10 0" />
      </g>
    );
  }
  const dy = mood === "thinking" ? -2 : 0;
  const r = mood === "alert" ? 5.5 : 4.5;
  return (
    <g>
      <circle cx="51" cy="36" r={r} fill="#fff" />
      <circle cx="69" cy="36" r={r} fill="#fff" />
      <circle cx={mood === "thinking" ? 52.5 : 51} cy={36 + dy} r="2.6" fill={INK} />
      <circle cx={mood === "thinking" ? 70.5 : 69} cy={36 + dy} r="2.6" fill={INK} />
      {mood === "sorry" && (
        <g stroke={INK} strokeWidth="2" strokeLinecap="round">
          <path d="M45 28 l9 3" />
          <path d="M75 28 l-9 3" />
        </g>
      )}
    </g>
  );
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case "celebrate":
      return <path d="M50 45 q10 12 20 0 z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />;
    case "thinking":
      return <circle cx="62" cy="47" r="2.6" fill={INK} />;
    case "alert":
      return <path d="M54 47 h12" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />;
    case "sorry":
      return <path d="M53 49 q7 -6 14 0" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />;
    default:
      return <path d="M53 45 q7 7 14 0" stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none" />;
  }
}

export default function Nyu({ mood = "calm", size = 96, className }: { mood?: Mood; size?: number; className?: string }) {
  const still = useReducedMotion();
  const raised = mood === "celebrate";
  const eyeStyle = { transformBox: "fill-box", transformOrigin: "center" } as const;

  return (
    <motion.svg
      key={mood /* remount → pop-in on every mood change */}
      role="img"
      aria-label={LABEL[mood]}
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      initial={still ? false : { scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
    >
      <motion.g
        animate={still ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* 1. flippers (front pair rises when celebrating) */}
        <ellipse cx="22" cy={raised ? 58 : 76} rx="14" ry="8" fill={SKIN} transform={`rotate(${raised ? -50 : -25} 22 ${raised ? 58 : 76})`} />
        <ellipse cx="98" cy={raised ? 58 : 76} rx="14" ry="8" fill={SKIN} transform={`rotate(${raised ? 50 : 25} 98 ${raised ? 58 : 76})`} />
        <ellipse cx="38" cy="100" rx="11" ry="7" fill={SKIN} />
        <ellipse cx="82" cy="100" rx="11" ry="7" fill={SKIN} />
        {/* 2. shell */}
        <ellipse cx="60" cy="74" rx="40" ry="31" fill={SHELL} stroke={SHELL_DARK} strokeWidth="3" />
        {/* 3. shell pattern */}
        <g fill="none" stroke={SAND} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" opacity="0.9">
          <path d="M60 58 l12 7 v14 l-12 7 l-12 -7 v-14 z" />
          <path d="M60 58 v-8 M72 65 l9 -5 M72 79 l9 5 M60 86 v8 M48 79 l-9 5 M48 65 l-9 -5" />
        </g>
        {/* 4. head */}
        <circle cx="60" cy="38" r="21" fill={SKIN} stroke={SHELL_DARK} strokeWidth="2" />
        {/* 5. eyes (blink every few seconds) */}
        <motion.g
          style={eyeStyle}
          animate={still ? undefined : { scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 0.25, times: [0, 0.4, 0.7, 1], repeat: Infinity, repeatDelay: 3.8 }}
        >
          <Eyes mood={mood} />
        </motion.g>
        {/* 6. mouth + cheeks */}
        <Mouth mood={mood} />
        <circle cx="44" cy="45" r="3.5" fill="#F4A6A0" opacity="0.7" />
        <circle cx="76" cy="45" r="3.5" fill="#F4A6A0" opacity="0.7" />
      </motion.g>
    </motion.svg>
  );
}
