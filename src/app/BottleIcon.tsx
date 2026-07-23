// Original bottle illustration - a generic sparkling-water bottle silhouette
// with a wavy blue label and rising bubbles. Deliberately NOT the real
// Żywiec Zdrój bottle shape, label design, or logo (see README "Branding").
export function BottleIcon({ className, faded = false }: { className?: string; faded?: boolean }) {
  return (
    <svg
      viewBox="0 0 40 80"
      className={className}
      style={faded ? { opacity: 0.35, filter: "grayscale(1)" } : undefined}
    >
      <path
        d="M15 4h10a2 2 0 0 1 2 2v6l3 5v55a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V17l3-5V6a2 2 0 0 1 2-2Z"
        fill="#38bdf8"
        stroke="#0284c7"
        strokeWidth="1.5"
      />
      <rect x="14" y="2" width="12" height="5" rx="1.5" fill="#0284c7" />
      <path
        d="M10 40h20v22a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V40Z"
        fill="#e0f2fe"
      />
      <path
        d="M10 40c3-2 7-2 10 0s7 2 10 0"
        fill="none"
        stroke="#0284c7"
        strokeWidth="1.5"
      />
      <circle cx="17" cy="30" r="1.6" fill="#e0f2fe" />
      <circle cx="22" cy="24" r="1.2" fill="#e0f2fe" />
      <circle cx="19" cy="52" r="1.4" fill="#7dd3fc" />
      <circle cx="24" cy="58" r="1" fill="#7dd3fc" />
    </svg>
  );
}
