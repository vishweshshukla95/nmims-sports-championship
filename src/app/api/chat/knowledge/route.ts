import { NextResponse } from "next/server";
import { buildKnowledgeBase } from "@/lib/chatbot/knowledge";
import { isValidServiceKey } from "@/lib/chatbot/config";

export const dynamic = "force-dynamic";

/**
 * GET /api/chat/knowledge
 * Called by the Python chatbot service to (re)build its search index.
 * Requires the shared CHATBOT_SERVICE_KEY in the `x-chatbot-key` header.
 */
export async function GET(request: Request) {
  if (!isValidServiceKey(request.headers.get("x-chatbot-key"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await buildKnowledgeBase();
  return NextResponse.json(
    { generatedAt: new Date().toISOString(), count: docs.length, docs },
    { headers: { "Cache-Control": "no-store" } }
  );
}
