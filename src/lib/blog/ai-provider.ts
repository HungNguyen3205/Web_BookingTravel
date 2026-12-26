import { BlogError } from "./access";

/**
 * Text models behind one small interface. Chosen on the server by environment variables; the key never leaves this file.
 *   BLOG_AI_PROVIDER  gemini | openai | anthropic   (openai = any service with the /chat/completions format)
 *   BLOG_AI_KEY, BLOG_AI_MODEL, BLOG_AI_BASE_URL, BLOG_AI_TIMEOUT_MS, BLOG_AI_DAILY_LIMIT
 * Without BLOG_AI_PROVIDER the site's existing Gemini key (GEMINI_API_KEY) is used when there is one.
 */
export type AiRequest = { system: string; prompt: string; signal: AbortSignal };
export type AiAnswer = { text: string; inputTokens: number; outputTokens: number };
type Provider = (r: AiRequest, c: AiConfig) => Promise<AiAnswer>;
export type AiConfig = { provider: "gemini" | "openai" | "anthropic"; model: string; key: string; baseUrl: string; timeoutMs: number; dailyLimit: number };

const num = (v: string | undefined, fallback: number) => (Number(v) > 0 ? Number(v) : fallback);
const DEFAULT_MODEL = { gemini: "gemini-3.8-flash", anthropic: "claude-opus-5-6", openai: "" };
const DEFAULT_URL = { gemini: "https://generativelanguage.googleapis.com/v1beta", anthropic: "", openai: "" };

/** null = not configured: the editor says so and keeps working without AI. */
export function aiConfig(env: Record<string, string | undefined> = process.env): AiConfig | null {
  const provider = (env.BLOG_AI_PROVIDER || (env.GEMINI_API_KEY ? "gemini" : "")) as AiConfig["provider"];
  if (!(provider in DEFAULT_MODEL)) return null;
  const key = env.BLOG_AI_KEY || (provider === "gemini" ? env.GEMINI_API_KEY : provider === "anthropic" ? env.ANTHROPIC_API_KEY : "") || "";
  const model = env.BLOG_AI_MODEL || (provider === "gemini" ? env.GEMINI_MODEL : "") || DEFAULT_MODEL[provider];
  const baseUrl = (env.BLOG_AI_BASE_URL || DEFAULT_URL[provider]).replace(/\/$/, "");
  if (!key || !model || (provider === "openai" && !baseUrl)) return null;
  return { provider, model, key, baseUrl, timeoutMs: num(env.BLOG_AI_TIMEOUT_MS, 90_000), dailyLimit: num(env.BLOG_AI_DAILY_LIMIT, 100) };
}

const failure = (status: number) =>
  status === 429
    ? new BlogError(429, "ai_quota", "Nhà cung cấp AI báo hết lượt. Vui lòng thử lại sau.")
    : status === 401 || status === 403
      ? new BlogError(503, "ai_config", "Khóa AI không hợp lệ hoặc không có quyền. Quản trị hệ thống cần kiểm tra cấu hình.")
      : new BlogError(502, "ai_failed", "AI đang gặp lỗi. Bài viết của bạn không bị ảnh hưởng — vui lòng thử lại.");
const cutOff = () => new BlogError(502, "ai_truncated", "Kết quả AI bị cắt giữa chừng nên không được dùng. Hãy xử lý một đoạn ngắn hơn.");
const refused = () => new BlogError(502, "ai_refused", "AI từ chối yêu cầu này. Hãy thử diễn đạt khác.");

async function post(url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
  if (!res.ok) {
    console.error(`blog ai: provider answered ${res.status}`); // status only: never the key or the article
    throw failure(res.status);
  }
  return res.json();
}

const providers: Record<AiConfig["provider"], Provider> = {
  async gemini({ system, prompt, signal }, c) {
    const d = await post(
      `${c.baseUrl}/models/${encodeURIComponent(c.model)}:generateContent`,
      { "x-goog-api-key": c.key },
      { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }] },
      signal,
    );
    const first = d.candidates?.[0];
    if (!first || d.promptFeedback?.blockReason || first.finishReason === "SAFETY") throw refused();
    if (first.finishReason === "MAX_TOKENS") throw cutOff();
    const text = (first.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
    return { text, inputTokens: d.usageMetadata?.promptTokenCount ?? 0, outputTokens: d.usageMetadata?.candidatesTokenCount ?? 0 };
  },
  async openai({ system, prompt, signal }, c) {
    const d = await post(`${c.baseUrl}/chat/completions`, { authorization: `Bearer ${c.key}` }, { model: c.model, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }, signal);
    const first = d.choices?.[0];
    if (first?.finish_reason === "content_filter") throw refused();
    if (first?.finish_reason === "length") throw cutOff();
    return { text: first?.message?.content ?? "", inputTokens: d.usage?.prompt_tokens ?? 0, outputTokens: d.usage?.completion_tokens ?? 0 };
  },
  async anthropic({ system, prompt, signal }, c) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: c.key, maxRetries: 1, ...(c.baseUrl ? { baseURL: c.baseUrl } : {}) });
    try {
      const m = await client.messages.stream({ model: c.model, max_tokens: 32_000, output_config: { effort: "medium" }, system, messages: [{ role: "user", content: prompt }] }, { signal }).finalMessage();
      if (m.stop_reason === "refusal") throw refused();
      if (m.stop_reason === "max_tokens") throw cutOff();
      return { text: m.content.map((b) => (b.type === "text" ? b.text : "")).join(""), inputTokens: m.usage.input_tokens, outputTokens: m.usage.output_tokens };
    } catch (e) {
      if (e instanceof Anthropic.APIError && e.status) throw failure(e.status);
      throw e;
    }
  },
};

export async function askAi(c: AiConfig, system: string, prompt: string, signal?: AbortSignal): Promise<AiAnswer> {
  const timeout = AbortSignal.timeout(c.timeoutMs);
  try {
    const answer = await providers[c.provider]({ system, prompt, signal: signal ? AbortSignal.any([signal, timeout]) : timeout }, c);
    if (!answer.text.trim()) throw new BlogError(502, "ai_empty", "AI không trả về nội dung. Vui lòng thử lại.");
    return answer;
  } catch (e) {
    if (e instanceof BlogError) throw e;
    if (signal?.aborted) throw new BlogError(499, "cancelled", "Đã hủy yêu cầu AI.");
    if (timeout.aborted) throw new BlogError(504, "ai_timeout", "AI trả lời quá lâu nên yêu cầu đã dừng. Vui lòng thử lại.");
    console.error("blog ai: request failed", (e as Error).name);
    throw failure(502);
  }
}
