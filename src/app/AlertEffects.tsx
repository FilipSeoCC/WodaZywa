"use client";

import { useEffect, useRef } from "react";
import type { StockStatus } from "@/lib/types";

function playQuack() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(650, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  } catch {
    // Web Audio unsupported/blocked - silently skip, vibration still fires.
  }
}

export function AlertEffects({ status, qty }: { status: StockStatus; qty: number }) {
  const lastQty = useRef<number | null>(null);

  useEffect(() => {
    const changed = lastQty.current !== null && lastQty.current !== qty;
    lastQty.current = qty;

    if ((status === "critical" || status === "empty") && changed) {
      if ("vibrate" in navigator) navigator.vibrate([200, 80, 200]);
      playQuack();
    }
  }, [status, qty]);

  return null;
}
