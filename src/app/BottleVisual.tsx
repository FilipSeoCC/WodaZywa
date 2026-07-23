import { BottleIcon } from "@/app/BottleIcon";

export function BottleVisual({ qty, max = 12 }: { qty: number; max?: number }) {
  const shown = Math.min(qty, max);
  const extra = qty - shown;

  return (
    <div className="flex flex-wrap items-end justify-center gap-1">
      {Array.from({ length: shown }).map((_, i) => (
        <BottleIcon key={i} className="h-14 w-auto" />
      ))}
      {qty === 0 && <BottleIcon className="h-14 w-auto" faded />}
      {extra > 0 && (
        <span className="ml-1 self-center text-lg font-semibold text-slate-500">+{extra}</span>
      )}
    </div>
  );
}
