"use client";

import { useState, useTransition } from "react";
import { dismissNotification } from "@/app/actions";

export type CriticalNotification = {
  id: string;
  productIcon: string;
  productName: string;
  qty: number;
  unit: string;
};

export function NotificationPopup({ notifications }: { notifications: CriticalNotification[] }) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [, startTransition] = useTransition();

  const visible = notifications.filter((n) => !dismissedIds.includes(n.id));
  const current = visible[0];

  if (!current) return null;

  function dismiss(id: string) {
    setDismissedIds((ids) => [...ids, id]);
    startTransition(async () => {
      await dismissNotification(id);
    });
  }

  return (
    <div className="fixed inset-x-4 top-4 z-50 flex items-start justify-between gap-3 rounded-2xl bg-rose-300 px-4 py-3 text-rose-950 shadow-lg">
      <p className="text-sm font-semibold">
        🚨 Krytyczny zapas: {current.productIcon} {current.productName} — zostało {current.qty}{" "}
        {current.unit}!
        {visible.length > 1 && (
          <span className="ml-1 font-normal opacity-70">(+{visible.length - 1} więcej)</span>
        )}
      </p>
      <button
        onClick={() => dismiss(current.id)}
        aria-label="Zamknij"
        className="shrink-0 text-rose-800"
      >
        ✕
      </button>
    </div>
  );
}
