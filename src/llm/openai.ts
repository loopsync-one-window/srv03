import { OpenAI } from "openai";
import { config } from "../config.js";
import { LLMProvider } from "./provider.js";

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: config.openaiApiKey });
  }

  async complete(prompt: string, options?: { maxTokens?: number }): Promise<string> {
    const res = await this.client.chat.completions.create({
      model: config.openaiModel,
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_tokens: options?.maxTokens ?? 2048
    });
    const text = res.choices?.[0]?.message?.content ?? "";
    return text;
  }
}
