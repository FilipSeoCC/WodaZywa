"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "wodazywa-install-dismissed";

export function InstallPrompt() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const dismissed = localStorage.getItem(DISMISS_KEY) === "1";

    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser/PWA state that only exists client-side
    if (isIos && !isStandalone && !dismissed) setShow(true);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-40 rounded-2xl bg-slate-900 p-4 text-sm text-white shadow-lg">
      <button
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, "1");
          setShow(false);
        }}
        className="absolute right-3 top-3 rounded-full p-2 text-slate-300 hover:text-white"
        aria-label="Zamknij"
      >
        ✕
      </button>
      <p className="pr-6 font-semibold">Dodaj Ninkę do ekranu głównego 📲</p>
      <p className="mt-1 text-slate-300">
        Stuknij ikonę <span className="font-semibold">Udostępnij</span> na dole Safari, a potem{" "}
        <span className="font-semibold">&bdquo;Dodaj do ekranu początkowego&rdquo;</span>. Tak zainstalowana
        appka otwiera się na pełnym ekranie jak natywna. Powiadomienia push jeszcze nie działają —
        na razie dźwięk i wibracja przy krytycznym zapasie pojawiają się tylko gdy appka jest otwarta.
      </p>
    </div>
  );
}
