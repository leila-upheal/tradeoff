// Anonymous usage counts via GoatCounter. Off unless the site was built with
// NEXT_PUBLIC_GOATCOUNTER_CODE. Never sends form inputs.
declare global {
  interface Window {
    goatcounter?: {
      count?: (options: { path: string; title?: string; event?: boolean }) => void;
    };
  }
}

export const GOATCOUNTER_CODE = process.env.NEXT_PUBLIC_GOATCOUNTER_CODE ?? "";
export const ANALYTICS_ENABLED = GOATCOUNTER_CODE.length > 0;

const sentOnce = new Set<string>();

export function track(event: string, { once = false }: { once?: boolean } = {}) {
  if (!ANALYTICS_ENABLED || typeof window === "undefined") return;
  if (once && sentOnce.has(event)) return;
  sentOnce.add(event);
  try {
    window.goatcounter?.count?.({ path: event, title: event, event: true });
  } catch {
    // Analytics must never break the app.
  }
}
