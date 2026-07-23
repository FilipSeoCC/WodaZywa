"use client";

import { useState, useTransition } from "react";
import { applyStockChange } from "@/app/actions";

export function QuickActions({
  productId,
  restockQty,
  currentQty,
}: {
  productId: string;
  restockQty: number;
  currentQty: number;
}) {
  const [isPending, startTransition] = useTransition();
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionValue, setCorrectionValue] = useState(currentQty);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ error?: string } | undefined>) {
    setError(null);
    startTransition(async () => {
      const res = await action();
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <button
          disabled={isPending || currentQty <= 0}
          onClick={() => run(() => applyStockChange(productId, -1, "decrement", { note: "Wypiłem jedną" }))}
          className="rounded-3xl bg-violet-100 px-4 py-5 text-lg font-semibold text-violet-800 shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          🥤 Wypiłem jedną
        </button>
        <button
          disabled={isPending}
          onClick={() => run(() => applyStockChange(productId, 1, "increment", { note: "+1 ręcznie" }))}
          className="rounded-3xl bg-emerald-100 px-4 py-5 text-lg font-semibold text-emerald-800 shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          ➕ Dodaj jedną
        </button>
        <button
          disabled={isPending}
          onClick={() =>
            run(() =>
              applyStockChange(productId, restockQty, "restock", {
                note: `Dokupiono paczkę (${restockQty})`,
              }),
            )
          }
          className="rounded-3xl bg-pink-300 px-4 py-5 text-lg font-semibold text-pink-950 shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          🛍️ Dokupiłem paczkę ({restockQty})
        </button>
        <button
          disabled={isPending}
          onClick={() => {
            setCorrectionValue(currentQty);
            setShowCorrection(true);
          }}
          className="rounded-3xl bg-amber-100 px-4 py-5 text-lg font-semibold text-amber-800 shadow-sm transition active:scale-95 disabled:opacity-40"
        >
          ✏️ Ustaw dokładnie
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {showCorrection && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 sm:items-center">
          <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <h3 className="mb-4 text-lg font-semibold text-slate-800">Ustaw dokładny stan</h3>
            <input
              type="number"
              min={0}
              value={correctionValue}
              onChange={(e) => setCorrectionValue(Number(e.target.value))}
              className="mb-4 w-full rounded-2xl border border-pink-200 px-4 py-3 text-xl outline-none focus:border-pink-400"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowCorrection(false)}
                className="flex-1 rounded-2xl bg-slate-100 px-4 py-3 font-semibold text-slate-700"
              >
                Anuluj
              </button>
              <button
                disabled={isPending}
                onClick={() => {
                  run(() =>
                    applyStockChange(productId, 0, "correction", {
                      note: "Ręczna korekta",
                      absoluteQty: correctionValue,
                    }),
                  );
                  setShowCorrection(false);
                }}
                className="flex-1 rounded-2xl bg-pink-300 px-4 py-3 font-semibold text-pink-950"
              >
                Zapisz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
