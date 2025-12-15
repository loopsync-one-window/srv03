import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "9000", 10),
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  openaiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini",
  dbUrl: process.env.DATABASE_URL || "",
  authTokenSecret: process.env.AUTH_TOKEN_SECRET || "dev-secret",
  jsonLimit: "5mb",
  cors: {
    origin: "*",  // <-- IMPORTANT FIX
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }
};

