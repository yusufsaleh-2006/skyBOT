import express, { type Express } from "express";
import cors from "cors";
import path from "path";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In production (Render), Express serves the built React frontend as well.
// In development, Vite handles the frontend on its own port — this block is skipped entirely.
if (process.env.NODE_ENV === "production") {
  const ui = path.resolve(process.cwd(), "artifacts/skybot/dist/public");
  app.use(express.static(ui));
}

app.use("/api", router);

// Catch-all so React Router (client-side navigation) works in production.
// Any URL that isn't an API route returns the React app's index.html.
if (process.env.NODE_ENV === "production") {
  const ui = path.resolve(process.cwd(), "artifacts/skybot/dist/public");
 app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(ui, "index.html"));
  });
}

export default app;
