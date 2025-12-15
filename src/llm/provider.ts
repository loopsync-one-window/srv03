export interface LLMProvider {
  complete(prompt: string, options?: { maxTokens?: number }): Promise<string>;
}
