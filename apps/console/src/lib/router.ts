import { useSyncExternalStore } from "react";

// Hash router: works on agency-core (/console/), Vercel, or any static host without server rewrites.
const sub = (l: () => void) => { window.addEventListener("hashchange", l); return () => window.removeEventListener("hashchange", l); };
export function useRoute(): string[] {
  const h = useSyncExternalStore(sub, () => window.location.hash);
  return (h.replace(/^#\/?/, "") || "dashboard").split("?")[0].split("/").filter(Boolean);
}
export const go = (path: string) => { window.location.hash = "/" + path.replace(/^\/+/, ""); };
export const href = (path: string) => "#/" + path.replace(/^\/+/, "");
