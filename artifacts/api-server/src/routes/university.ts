import { Router } from "express";
import { universityData } from "../data/university.js";

const router = Router();

router.get("/university", (_req, res) => {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate");
  res.json(universityData);
});

export default router;
