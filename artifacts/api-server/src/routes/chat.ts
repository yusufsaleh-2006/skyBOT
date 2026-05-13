import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { detectIntent, detectProgram, buildResponse } from "../data/nlp.js";

const router = Router();

router.post("/chat", async (req: Request, res: Response) => {
  const { conversationId, message, history = [] } = req.body as {
    conversationId?: string;
    message?: string;
    history?: { role: string; content: string }[];
  };

  if (!message?.trim()) {
    res.status(400).json({ error: "message is required" });
    return;
  }

  const intent  = detectIntent(message);
  const program = detectProgram(message);
  const reply   = buildResponse(intent, program, message, history);

  const now = new Date();
  const ts  = now.toISOString();

  // Parse conversationId — local-* prefixes are temporary client-side IDs
  // that haven't been persisted yet, so we treat them as no conversation.
  let resolvedConvId: number | null = null;
  if (conversationId && !conversationId.startsWith("local-")) {
    const parsed = parseInt(conversationId, 10);
    if (!isNaN(parsed)) resolvedConvId = parsed;
  }

  let savedUserMsgId: string = `u-${Date.now()}`;
  let savedBotMsgId:  string = `a-${Date.now()}`;

  try {
    const [userMsg] = await db.insert(messagesTable).values({
      conversationId: resolvedConvId ?? 0,
      role: "user",
      content: message,
      intent,
      program: program ?? null,
    }).returning();

    const [botMsg] = await db.insert(messagesTable).values({
      conversationId: resolvedConvId ?? 0,
      role: "assistant",
      content: reply,
      intent,
      program: program ?? null,
    }).returning();

    savedUserMsgId = String(userMsg.id);
    savedBotMsgId  = String(botMsg.id);

    if (resolvedConvId !== null) {
      await db
        .update(conversationsTable)
        .set({
          messageCount: sql`${conversationsTable.messageCount} + 2`,
          updatedAt: now,
        })
        .where(eq(conversationsTable.id, resolvedConvId));
    }
  } catch (err) {
    req.log.warn({ err }, "DB write failed — responding without persistence");
  }

  res.json({
    userMessage:      { id: savedUserMsgId, conversationId: conversationId ?? null, role: "user",      content: message, createdAt: ts },
    assistantMessage: { id: savedBotMsgId,  conversationId: conversationId ?? null, role: "assistant", content: reply,   createdAt: ts },
    intent,
    program: program ?? null,
  });
});

export default router;
