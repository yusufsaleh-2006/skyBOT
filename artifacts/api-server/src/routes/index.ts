import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import universityRouter from "./university.js";
import conversationsRouter from "./conversations.js";
import messagesRouter from "./messages.js";
import chatRouter from "./chat.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(universityRouter);
router.use(conversationsRouter);
router.use(messagesRouter);
router.use(chatRouter);

export default router;
