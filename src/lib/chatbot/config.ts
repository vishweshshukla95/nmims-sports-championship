import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Base URL of the Python chatbot service, e.g. https://nmims-chatbot.onrender.com */
export function chatbotServiceUrl(): string | null {
  const url = process.env.CHATBOT_SERVICE_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

/** Shared secret between this site and the chatbot service (never sent to browsers). */
export function chatbotServiceKey(): string | null {
  const key = process.env.CHATBOT_SERVICE_KEY?.trim();
  return key && key.length >= 16 ? key : null;
}

/** Constant-time check of the key the chatbot service sends back to us. */
export function isValidServiceKey(provided: string | null): boolean {
  const expected = chatbotServiceKey();
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
