"use client";

import { useState, useTransition } from "react";
import { undoLastOperation } from "@/app/actions";

export function UndoButton({ productId }: { productId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="text-center">
      <button
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await undoLastOperation(productId);
            if (res?.error) setError(res.error);
          })
        }
        className="text-sm font-medium text-slate-500 underline decoration-dotted hover:text-slate-600 disabled:opacity-50"
      >
        {isPending ? "Cofam…" : "↩ Cofnij ostatnią zmianę"}
      </button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
