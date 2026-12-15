import { logger, type Config } from "@agency/shared";

const log = logger("voice");

/**
 * Jarvis voice, lean version: ElevenLabs text-to-speech → audio file sent on Telegram.
 * No phone number and no Twilio needed. Real phone calls can be added later with ELEVENLABS_AGENT_ID + a phone number.
 */
export async function speak(config: Config, text: string): Promise<Buffer | null> {
  if (config.mock.voice || !config.ELEVENLABS_VOICE_ID) { log.info("[mock voice] skipped", { chars: text.length }); return null; }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${config.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": config.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, 2500), model_id: config.ELEVENLABS_MODEL_ID }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!r.ok) { log.error("tts failed", { status: r.status }); return null; }
  return Buffer.from(await r.arrayBuffer());
}

/** Optional, for later: start a real outbound call through an ElevenLabs agent + phone number. */
export async function callOwner(config: Config, briefing: string): Promise<boolean> {
  if (config.mock.voice || !config.ELEVENLABS_AGENT_ID || !config.ELEVENLABS_PHONE_NUMBER_ID || !config.OWNER_PHONE_E164) return false;
  const r = await fetch("https://api.elevenlabs.io/v1/convai/twilio/outbound-call", {
    method: "POST",
    headers: { "xi-api-key": config.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({
      agent_id: config.ELEVENLABS_AGENT_ID,
      agent_phone_number_id: config.ELEVENLABS_PHONE_NUMBER_ID,
      to_number: config.OWNER_PHONE_E164,
      conversation_initiation_client_data: { dynamic_variables: { briefing } },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) log.error("outbound call failed", { status: r.status });
  return r.ok;
}
