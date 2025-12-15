import express from "express";
import cors from "cors";
import morgan from "morgan";
import { config } from "./config.js";
import { logger } from "./utils/logger.js";
import { healthRouter } from "./routes/health.js";
import { authRouter } from "./routes/auth.js";
import { stateRouter } from "./routes/state.js";
import { buildAgentRouter } from "./routes/agent.js";
import { OpenAIProvider } from "./llm/openai.js";
import { threadsRouter } from "./routes/threads.js";
import { feedbackRouter } from "./routes/feedback.js";
import { ceresRouter } from "./routes/ceres.js";

const app = express();

// JSON limit
app.use(express.json({ limit: config.jsonLimit }));

// ---- FIXED CORS ----
app.use(
  cors({
    origin: "*",  // allow ALL origins (required for Chrome extension panel running on any page)
    methods: ["GET", "POST", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Pepron-Key", "accessToken", "Accept"],
    optionsSuccessStatus: 204,
  })
);

// Ensure preflight OPTIONS is handled globally
app.options("*", cors());

// Logging
app.use(morgan("tiny"));

// Routes
app.use(healthRouter);
app.use(authRouter);

const provider = new OpenAIProvider();
app.use(buildAgentRouter(provider));
app.use(stateRouter);
app.use(threadsRouter);
app.use(feedbackRouter);
app.use(ceresRouter);

// Global error handler
app.use(
  (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error("unhandled", err);
    res.status(500).json({ error: "Internal server error" });
  }
);

// Start server
app.listen(config.port, () => {
  logger.info(`listening`, { port: config.port });
});
