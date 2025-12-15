export function estimateTokens(text: string): number {
  const len = (text || "").length;
  return Math.ceil(len / 4);
}

export function willExceedThreshold(inputText: string, maxOutputTokens: number, threshold = 350000) {
  const approxInput = estimateTokens(inputText);
  return approxInput + (maxOutputTokens || 0) > threshold;
}

