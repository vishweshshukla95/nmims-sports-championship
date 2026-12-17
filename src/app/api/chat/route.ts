import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { chatbotServiceKey, chatbotServiceUrl } from "@/lib/chatbot/config";

export const dynamic = "force-dynamic";

const turnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(1500),
});

const bodySchema = z.object({
  message: z.string().trim().min(2, "Please type a question.").max(500, "Please keep questions under 500 characters."),
  history: z.array(turnSchema).max(6).optional().default([]),
});

const serviceResponseSchema = z.object({
  answer: z.string(),
  sources: z
    .array(z.object({ title: z.string(), url: z.string() }))
    .default([]),
  grounded: z.boolean().default(true),
});

const FALLBACK =
  "The assistant is unavailable right now. Please check the Rules & FAQ page or contact the Organising Committee on the Contact page.";

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * POST /api/chat
 * Body: { message: string, history?: {role, content}[] }
 * Forwards the question to the Python RAG service and returns { answer, sources }.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(`chat:${clientIp(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many questions. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((limit.reset - Date.now()) / 1000)) } }
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  const url = chatbotServiceUrl();
  const key = chatbotServiceKey();
  if (!url || !key) {
    return NextResponse.json({ answer: FALLBACK, sources: [], grounded: false }, { status: 503 });
  }

  try {
    const res = await fetch(`${url}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-chatbot-key": key },
      body: JSON.stringify({ question: parsed.data.message, history: parsed.data.history }),
      // Render free instances can take ~30-50 s to wake from sleep.
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[chatbot] service responded ${res.status}`);
      return NextResponse.json({ answer: FALLBACK, sources: [], grounded: false }, { status: 502 });
    }

    const data = serviceResponseSchema.safeParse(await res.json());
    if (!data.success) {
      console.error("[chatbot] unexpected service response shape");
      return NextResponse.json({ answer: FALLBACK, sources: [], grounded: false }, { status: 502 });
    }

    // Only allow site-relative source links through to the browser.
    const sources = data.data.sources.filter((s) => s.url.startsWith("/"));
    return NextResponse.json({ ...data.data, sources });
  } catch (err) {
    console.error("[chatbot] request failed:", err);
    return NextResponse.json({ answer: FALLBACK, sources: [], grounded: false }, { status: 504 });
  }
}
