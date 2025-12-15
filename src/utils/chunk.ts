import type { CeresPageSnapshot } from "../types/Snapshot.js";

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractSectionsFromHtml(html: string): string[] {
  const sections: string[] = [];
  const headingRegex = /<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const indices: { idx: number; title: string }[] = [];
  while ((match = headingRegex.exec(html))) {
    indices.push({ idx: match.index, title: stripHtml(match[0]) });
  }
  if (indices.length === 0) {
    const text = stripHtml(html);
    return text.length ? [text] : [];
  }
  for (let i = 0; i < indices.length; i++) {
    const start = indices[i].idx;
    const end = i + 1 < indices.length ? indices[i + 1].idx : html.length;
    const chunkHtml = html.slice(start, end);
    const text = stripHtml(chunkHtml);
    if (text) sections.push(text);
  }
  return sections;
}

export function extractSectionsFromSnapshot(snapshot: CeresPageSnapshot): string[] {
  const parts: string[] = [];
  for (const h of snapshot.headings || []) {
    if (h && h.text) parts.push(`${h.text}`);
  }
  for (const b of snapshot.rawTextBlocks || []) {
    if (b && b.text) parts.push(b.text);
  }
  for (const l of snapshot.links || []) {
    if (l && l.text) parts.push(l.text);
  }
  for (const btn of snapshot.buttons || []) {
    if (btn && btn.text) parts.push(btn.text);
  }
  for (const ie of snapshot.interactiveElements || []) {
    if (ie && ie.text) parts.push(ie.text);
  }
  // Include non-sensitive input context (placeholder only)
  for (const inp of snapshot.inputs || []) {
    if (inp && (inp as any).placeholder) parts.push(String((inp as any).placeholder));
  }
  return parts.filter(Boolean);
}

export function mergeSectionsIntoChunks(sections: string[], approxCharsPerChunk = 32000): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const s of sections) {
    if (current.length + s.length > approxCharsPerChunk) {
      if (current.trim()) chunks.push(current.trim());
      current = s;
    } else {
      current += (current ? "\n\n" : "") + s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}
