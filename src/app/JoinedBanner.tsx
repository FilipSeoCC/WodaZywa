"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function JoinedBanner({ show }: { show: boolean }) {
  const [visible, setVisible] = useState(show);
  const router = useRouter();

  useEffect(() => {
    if (!show) return;
    // Strip the ?joined=1 param so a refresh doesn't keep showing the banner.
    router.replace("/", { scroll: false });
    const timer = setTimeout(() => setVisible(false), 6000);
    return () => clearTimeout(timer);
  }, [show, router]);

  if (!visible) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-pink-300 px-4 py-3 text-pink-950 shadow-lg">
      <p className="text-sm font-semibold">🎉 Dołączyłeś/aś do domku! Elvis merda ogonem z radości.</p>
      <button
        onClick={() => setVisible(false)}
        aria-label="Zamknij"
        className="shrink-0 rounded-full p-2 text-pink-800"
      >
        ✕
      </button>
    </div>
  );
}
