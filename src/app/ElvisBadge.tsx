"use client";

import { useEffect, useState } from "react";

const ELVIS_LINES = [
  "Elvis czuwa",
  "Daj mi przekąskę 🦴",
  "Pomiziaj mnie 🥺",
  "Kochaj mnieee 💕",
  "Hau! Pilnuję zapasów",
  "Elvis aprobuje ten zapas wody",
];

export function ElvisBadge() {
  const [line, setLine] = useState(ELVIS_LINES[0]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- picking client-only randomness after mount avoids an SSR/client hydration mismatch
    setLine(ELVIS_LINES[Math.floor(Math.random() * ELVIS_LINES.length)]);
  }, []);

  return (
    <span className="flex items-center gap-1 rounded-full bg-white/70 px-3 py-1.5 text-xs font-semibold text-pink-600 shadow-sm">
      🐶 {line}
    </span>
  );
}
