"use client";

import { useState, useTransition } from "react";
import type { ProductInput } from "@/app/actions";

const emptyInput: ProductInput = {
  name: "",
  icon: "📦",
  unit: "sztuka",
  minThreshold: 2,
  criticalThreshold: 1,
  defaultRestockQty: 1,
  initialQty: 0,
};

export function ProductForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  showInitialQty = false,
}: {
  initial?: Partial<ProductInput>;
  submitLabel: string;
  onSubmit: (input: ProductInput) => Promise<{ error?: string } | undefined>;
  onCancel?: () => void;
  showInitialQty?: boolean;
}) {
  const [values, setValues] = useState<ProductInput>({ ...emptyInput, ...initial });
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-5">
      <div className="flex gap-3">
        <input
          value={values.icon}
          onChange={(e) => set("icon", e.target.value)}
          placeholder="🥛"
          className="w-16 rounded-xl border border-slate-200 px-3 py-3 text-center text-xl"
        />
        <input
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Nazwa produktu"
          className="flex-1 rounded-xl border border-slate-200 px-4 py-3"
        />
      </div>
      <input
        value={values.unit}
        onChange={(e) => set("unit", e.target.value)}
        placeholder="Jednostka (np. butelka)"
        className="rounded-xl border border-slate-200 px-4 py-3"
      />
      <div className="grid grid-cols-3 gap-3">
        <label className="text-xs text-slate-500">
          Min. zapas
          <input
            type="number"
            min={0}
            value={values.minThreshold}
            onChange={(e) => set("minThreshold", Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </label>
        <label className="text-xs text-slate-500">
          Krytyczny
          <input
            type="number"
            min={0}
            value={values.criticalThreshold}
            onChange={(e) => set("criticalThreshold", Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </label>
        <label className="text-xs text-slate-500">
          Paczka
          <input
            type="number"
            min={1}
            value={values.defaultRestockQty}
            onChange={(e) => set("defaultRestockQty", Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </label>
      </div>

      {showInitialQty && (
        <label className="text-xs text-slate-500">
          Obecny stan na start
          <input
            type="number"
            min={0}
            value={values.initialQty}
            onChange={(e) => set("initialQty", Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </label>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        {onCancel && (
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl bg-slate-200 px-4 py-3 font-semibold text-slate-700"
          >
            Anuluj
          </button>
        )}
        <button
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const res = await onSubmit(values);
              if (res?.error) setError(res.error);
              else if (!initial) setValues(emptyInput);
            })
          }
          className="flex-1 rounded-xl bg-pink-300 px-4 py-3 font-semibold text-pink-950 disabled:opacity-60"
        >
          {isPending ? "Zapisuję…" : submitLabel}
        </button>
      </div>
    </div>
  );
}
