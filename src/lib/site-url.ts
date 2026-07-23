// Resolves the base URL for building auth redirect links (email confirmation,
// magic link callback). Vercel injects VERCEL_PROJECT_PRODUCTION_URL /
// VERCEL_URL automatically on every deployment, so this works out of the box
// without needing NEXT_PUBLIC_SITE_URL to be configured manually - if that
// step is skipped, confirmation emails sent from a deployed instance would
// otherwise point at http://localhost.
export function getSiteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3210";
}
