"use client";

import { useTransition } from "react";
import { resolveShoppingListItem } from "@/app/actions";

export function ShoppingListItemRow({
  itemId,
  icon,
  name,
  addedByName,
}: {
  itemId: string;
  icon: string;
  name: string;
  addedByName: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <li className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
      <div>
        <p className="font-semibold text-slate-800">
          {icon} {name}
        </p>
        <p className="text-xs text-slate-500">dodał(a): {addedByName}</p>
      </div>
      <button
        disabled={isPending}
        onClick={() => startTransition(async () => { await resolveShoppingListItem(itemId); })}
        className="rounded-lg bg-pink-300 px-3 py-2 text-sm font-semibold text-pink-950 disabled:opacity-60"
      >
        Kupione ✓
      </button>
    </li>
  );
}
