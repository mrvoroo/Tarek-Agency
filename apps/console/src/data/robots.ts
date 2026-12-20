import type { Agent, DeptId, Pt } from "./types";

/**
 * Robot characters cut from Tarek's character sheets (public/agents/<key>-<view>.webp).
 * One sheet per department. Agents that share a department reuse its robot with a tint,
 * so every agent stays recognisable without inventing new characters.
 */
export type RobotKey = "exec" | "sales" | "uiux" | "dev" | "marketing" | "qa" | "delivery";
export type View = "front" | "side" | "back";

export const ROBOT_NAME: Record<RobotKey, string> = {
  exec: "ExecutiveCore-Bot", sales: "SalesReach-Bot", uiux: "DesignCraft-Bot", dev: "WebBuilder-Bot",
  marketing: "MarketScale-Bot", qa: "AuditGuard-Bot", delivery: "SupportSync-Bot",
};

/** Sheets whose side view is cut off at the edge of the image use the front view instead. */
const NO_SIDE: RobotKey[] = ["exec", "uiux"];

const TINT: Record<string, string> = {
  jarvis: "hue-rotate(-28deg) saturate(1.25)",
  finance: "hue-rotate(140deg) saturate(.85) brightness(1.05)",
  inbox: "hue-rotate(-20deg) saturate(1.2)",
  copywriter: "hue-rotate(40deg) saturate(1.1)",
  "seo-legal": "",
  "ads-creative": "",
  auditor: "hue-rotate(-35deg) saturate(1.1)",
};

export function robotOf(a: Agent): { key: RobotKey; filter: string } {
  const key = (a.dept === "lounge" || a.dept === "brain" ? "exec" : a.dept) as RobotKey;
  return { key, filter: TINT[a.id] ?? "" };
}

export const sprite = (key: RobotKey, v: View, small = false) => `./agents/${key}-${v === "side" && NO_SIDE.includes(key) ? "front" : v}${small ? "-s" : ""}.webp`;
export const head = (key: RobotKey) => `./agents/${key}-head.webp`;
export const viewFor = (key: RobotKey, v: View): View => (v === "side" && NO_SIDE.includes(key) ? "front" : v);

/**
 * Close-up scenes: Tarek's empty close-ups of each department (public/scenes/<dept>.webp, 16:9).
 * spots = where a robot's feet stand (percent of the scene), h = robot height in percent of the scene height.
 * screen = a live data panel placed on a wall screen of the scene.
 */
export interface Scene { img: string; spots: Pt[]; h: number; screen?: { x: number; y: number; w: number } }
export const SCENES: Partial<Record<DeptId, Scene>> = {
  exec: { img: "exec", h: 23, spots: [{ x: 40, y: 63 }, { x: 60, y: 70 }, { x: 27, y: 69 }, { x: 70, y: 56 }], screen: { x: 29, y: 31, w: 21 } },
  sales: { img: "sales", h: 30, spots: [{ x: 32, y: 65 }, { x: 52, y: 69 }, { x: 72, y: 64 }, { x: 88, y: 60 }], screen: { x: 80.5, y: 35, w: 19 } },
  uiux: { img: "uiux", h: 17, spots: [{ x: 38, y: 58 }, { x: 70, y: 58 }, { x: 84, y: 53 }], screen: { x: 80, y: 22, w: 18 } },
  dev: { img: "dev", h: 18, spots: [{ x: 30, y: 56 }, { x: 46, y: 61 }, { x: 70, y: 60 }], screen: { x: 22, y: 22, w: 20 } },
  marketing: { img: "marketing", h: 29, spots: [{ x: 50, y: 65 }, { x: 25, y: 74 }, { x: 72, y: 64 }], screen: { x: 36, y: 41, w: 24 } },
  qa: { img: "qa", h: 22, spots: [{ x: 64, y: 75 }, { x: 42, y: 84 }, { x: 28, y: 89 }], screen: { x: 58, y: 50, w: 17 } },
  delivery: { img: "delivery", h: 22, spots: [{ x: 50, y: 75 }, { x: 36, y: 82 }, { x: 76, y: 86 }], screen: { x: 24, y: 60, w: 20 } },
  lounge: { img: "lounge", h: 17, spots: [{ x: 47, y: 80 }, { x: 63, y: 85 }, { x: 37, y: 64 }, { x: 76, y: 74 }, { x: 57, y: 74 }, { x: 31, y: 82 }, { x: 69, y: 64 }, { x: 41, y: 73 }] },
};

/** Doors where each room meets the central spine. Agents walk room → door → spine → door → room. */
export const DOORS: Record<DeptId, Pt> = {
  exec: { x: 50.3, y: 28.5 }, sales: { x: 40.5, y: 41.5 }, uiux: { x: 60.5, y: 40.5 },
  dev: { x: 61.5, y: 52 }, marketing: { x: 37.5, y: 55 }, qa: { x: 37.5, y: 70 },
  delivery: { x: 62.5, y: 68.5 }, lounge: { x: 50, y: 61.5 }, brain: { x: 50.3, y: 46 },
};
