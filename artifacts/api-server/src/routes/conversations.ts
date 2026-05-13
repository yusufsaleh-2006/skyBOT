import { Router, type Request, type Response } from "express";
import { db } from "@workspace/db";
import { conversationsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.post("/conversations", async (req: Request, res: Response) => {
  try {
    const { title } = req.body as { title?: string };
    const [conv] = await db
      .insert(conversationsTable)
      .values({ title: (title ?? "New Chat").slice(0, 80) })
      .returning();
    res.status(201).json({ id: String(conv.id), title: conv.title, createdAt: conv.createdAt, messageCount: conv.messageCount });
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    // Graceful fallback so chat still works
    res.json({ id: String(Date.now()), title: "Chat", createdAt: new Date().toISOString(), messageCount: 0 });
  }
});

router.get("/conversations", async (req: Request, res: Response) => {
  try {
    const convs = await db
      .select()
      .from(conversationsTable)
      .orderBy(desc(conversationsTable.updatedAt))
      .limit(50);
    res.json(convs.map(c => ({ ...c, id: String(c.id) })));
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.json([]);
  }
});

export default router;
