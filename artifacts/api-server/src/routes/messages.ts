import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { messagesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";

const router = Router();

router.get("/messages", async (req: Request, res: Response) => {
  const conversationId = req.query["conversationId"];
  if (!conversationId || typeof conversationId !== "string") {
    res.status(400).json({ error: "conversationId query param required" });
    return;
  }

  const numId = parseInt(conversationId, 10);
  if (isNaN(numId)) {
    res.json([]);
    return;
  }

  try {
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, numId))
      .orderBy(asc(messagesTable.createdAt));
    res.json(msgs.map(m => ({ ...m, id: String(m.id), conversationId: String(m.conversationId) })));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch messages");
    res.json([]);
  }
});

export default router;
