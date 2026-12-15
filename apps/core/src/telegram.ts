import { logger, type Approver, type Config } from "@agency/shared";
import type { Brain } from "@agency/brain";

const log = logger("telegram");

export type Button = { text: string; data: string };

/**
 * Minimal Telegram Bot API client (plain fetch, no library).
 * Mock mode (no TELEGRAM_BOT_TOKEN): every message is printed and stored in `outbox`, nothing leaves the machine.
 */
export class Notifier {
  constructor(private config: Config, private brain: Brain) {}

  chatFor(who: Approver): string | undefined {
    return who === "tarek" ? this.config.TELEGRAM_OWNER_CHAT_ID : this.config.TELEGRAM_DEV_CHAT_ID ?? this.config.TELEGRAM_OWNER_CHAT_ID;
  }

  /** Maps a Telegram chat id back to a person. Anyone else is ignored. */
  whoIs(chatId: string | number): Approver | null {
    const c = String(chatId);
    if (c && c === this.config.TELEGRAM_OWNER_CHAT_ID) return "tarek";
    if (c && c === this.config.TELEGRAM_DEV_CHAT_ID) return "ahmad";
    return null;
  }

  async send(to: Approver, text: string, buttons?: Button[][]): Promise<void> {
    const chat = this.chatFor(to);
    if (this.config.mock.telegram || !chat) {
      log.info("[mock telegram]", { to, text, buttons: buttons?.flat().map((b) => b.text) });
      await this.brain.outbox("telegram", to, text, { buttons }, false);
      return;
    }
    await this.api("sendMessage", {
      chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true,
      ...(buttons ? { reply_markup: { inline_keyboard: buttons.map((row) => row.map((b) => ({ text: b.text, callback_data: b.data }))) } } : {}),
    });
    await this.brain.outbox("telegram", to, text, {}, true);
  }

  async sendAudio(to: Approver, audio: Buffer, caption: string) {
    const chat = this.chatFor(to);
    if (this.config.mock.telegram || !chat) { log.info("[mock telegram audio]", { to, bytes: audio.length }); return; }
    const form = new FormData();
    form.set("chat_id", chat);
    form.set("caption", caption.slice(0, 1000));
    form.set("audio", new Blob([new Uint8Array(audio)], { type: "audio/mpeg" }), "jarvis.mp3");
    await this.api("sendAudio", form);
  }

  async answerCallback(callbackId: string, text: string) {
    if (!this.config.mock.telegram) await this.api("answerCallbackQuery", { callback_query_id: callbackId, text });
  }

  async editMessage(chatId: string | number, messageId: number, text: string) {
    if (!this.config.mock.telegram) await this.api("editMessageText", { chat_id: chatId, message_id: messageId, text, parse_mode: "HTML" });
  }

  async api<T = unknown>(method: string, body: Record<string, unknown> | FormData): Promise<T> {
    const isForm = body instanceof FormData;
    const r = await fetch(`https://api.telegram.org/bot${this.config.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: isForm ? undefined : { "Content-Type": "application/json" },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(method === "getUpdates" ? 40_000 : 15_000),
    });
    const out = (await r.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
    if (!out.ok) { log.error("telegram api error", { method, description: out.description }); throw new Error(`telegram ${method}: ${out.description}`); }
    return out.result as T;
  }
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
