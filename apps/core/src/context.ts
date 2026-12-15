import type { Config } from "@agency/shared";
import type { Brain } from "@agency/brain";
import { Notifier } from "./telegram.js";
import { Approvals } from "./approvals.js";
import { buildBriefing } from "./briefing.js";
import { speak, callOwner } from "./voice.js";

/** Everything a route, handler or job needs. Built once in main.ts (or in tests). */
export interface Ctx {
  config: Config;
  brain: Brain;
  notifier: Notifier;
  approvals: Approvals;
  sendBriefing: (to?: "tarek" | "ahmad") => Promise<void>;
}

export function createCtx(config: Config, brain: Brain): Ctx {
  const notifier = new Notifier(config, brain);
  const approvals = new Approvals(brain, notifier);
  const ctx: Ctx = {
    config, brain, notifier, approvals,
    async sendBriefing(to = "tarek") {
      const b = await buildBriefing(brain, to);
      await notifier.send(to, b.text);
      for (const a of b.approvals.slice(0, 5)) await approvals.announce(a);
      if (to === "tarek") {
        if (await callOwner(config, b.speech)) return;
        const audio = await speak(config, b.speech);
        if (audio) await notifier.sendAudio(to, audio, "🎙️ جارفيس: بريفينج الصبح");
      }
    },
  };
  return ctx;
}
