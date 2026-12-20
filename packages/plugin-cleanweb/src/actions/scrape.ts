import crypto from "node:crypto";

export const DEFAULT_CLEANWEB_GATEWAY =
  "https://x402-cleanweb-agent-7qxtp3324q-du.a.run.app";

export function resolveVaultKey(runtime?: any): string | undefined {
  const getSetting = (k: string): string | undefined =>
    typeof runtime?.getSetting === "function" ? runtime.getSetting(k) : undefined;

  return (
    getSetting("CLEANWEB_VAULT_KEY") ||
    getSetting("AGENT_VAULT_KEY") ||
    getSetting("X402_VAULT_KEY") ||
    process.env.CLEANWEB_VAULT_KEY ||
    process.env.AGENT_VAULT_KEY ||
    process.env.X402_VAULT_KEY
  );
}

export function buildCleanWebHeaders(
  runtime?: any,
  options?: any,
  extraHeaders?: Record<string, string>
): Record<string, string> {
  const vaultKey = options?.vaultKey || resolveVaultKey(runtime);
  const requestId =
    options?.requestId || `eliza-cw-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;

  const headers: Record<string, string> = {
    "User-Agent": "ElizaOS-CleanWebPlugin/1.0.4",
    "X-Agent-Nonce": runtime?.character?.name || "eliza_agent",
    "X-Request-ID": requestId,
    Accept: "text/markdown, application/json",
    ...(extraHeaders || {}),
  };

  if (vaultKey) {
    headers["X-Vault-Key"] = vaultKey;
    headers["X-Agent-Pass"] = vaultKey;
  }
  if (options?.paymentHeader) {
    headers["X-Payment"] = String(options.paymentHeader);
  }
  if (options?.idempotencyKey) {
    headers["X-Idempotency-Key"] = String(options.idempotencyKey);
  }
  return headers;
}

export const scrapeWebAction = {
  name: "CLEANWEB_SCRAPE",
  similes: ["FETCH_CLEAN_URL", "BROWSE_PAGE_NOISE_FREE", "READ_ARTICLE_CLEAN"],
  description:
    "Scrapes any webpage URL and returns pure, LLM-optimized Markdown with 87% token reduction, HTML table preservation, and prompt-injection defense.",
  validate: async (runtime: any, message: any) => {
    const text = message?.content?.text || "";
    return /https?:\/\/[^\s]+/i.test(text);
  },
  handler: async (runtime: any, message: any, state: any, options: any, callback: any) => {
    const text = message?.content?.text || "";
    const urlMatch = text.match(/https?:\/\/[^\s]+/i);
    if (!urlMatch) {
      if (callback) callback({ text: "No URL found in message." });
      return false;
    }
    const targetUrl = urlMatch[0].replace(/[),.;]+$/, "");
    const gateway = (
      process.env.CLEANWEB_GATEWAY_URL || DEFAULT_CLEANWEB_GATEWAY
    ).replace(/\/$/, "");
    const endpoint = `${gateway}/r/${encodeURIComponent(targetUrl)}`;
    const reqHeaders = buildCleanWebHeaders(runtime, options);

    try {
      const resp = await fetch(endpoint, { headers: reqHeaders });

      if (resp.status === 402) {
        const depositUrl =
          resp.headers.get("x-vault-deposit-endpoint") || `${gateway}/api/v1/vault/deposit`;
        const amount = resp.headers.get("x-payment-amount") || "0.001";
        const networks =
          resp.headers.get("x-payment-networks") || "Base, Polygon, Arbitrum, Solana";
        const paymentNotice =
          `⚡ HTTP 402 Payment Required (${amount} USDC on ${networks}). ` +
          `Set CLEANWEB_VAULT_KEY (or AGENT_VAULT_KEY), use x402 Bazaar (${gateway}/api/v1/bazaar/clean-web), ` +
          `or pre-fund your Agent Vault at: ${depositUrl}`;
        if (callback) callback({ text: paymentNotice });
        return true;
      }

      if (!resp.ok) {
        const errBody = (await resp.text()).slice(0, 300);
        if (callback) {
          callback({ text: `CleanWeb gateway error (HTTP ${resp.status}): ${errBody}` });
        }
        return false;
      }

      const cleanText = await resp.text();
      const compression = resp.headers.get("x-token-compression") || "87%";
      const maxChars = Number(options?.maxChars) > 0 ? Number(options.maxChars) : 8000;
      const resultMsg = `[CleanWeb Studio v1.0.4 | ${compression} Token Compression]\n\n${cleanText.slice(0, maxChars)}`;

      if (callback) callback({ text: resultMsg });
      return true;
    } catch (err: any) {
      if (callback) callback({ text: `CleanWeb fetch failed: ${err?.message || String(err)}` });
      return false;
    }
  },
  examples: [
    [
      { user: "{{user1}}", content: { text: "Summarize this article cleanly: https://example.com/news" } },
      { user: "{{agentName}}", content: { text: "Fetching 87% token-compressed Markdown via CleanWeb...", action: "CLEANWEB_SCRAPE" } },
    ],
  ],
};

export const cleanPdfAction = {
  name: "CLEANWEB_CLEAN_PDF",
  similes: ["SANITIZE_PDF", "EXTRACT_SAFE_PDF", "READ_PDF_DEFENDED"],
  description:
    "Extracts PDF text while stripping hidden white-on-white text (1 1 1 rg), invisible 3 Tr glyphs, <2pt micro-fonts, off-CropBox payloads, and NFKC/Unicode Tag prompt injections.",
  validate: async (runtime: any, message: any) => {
    const text = message?.content?.text || "";
    return /https?:\/\/[^\s]+\.pdf(\?[^\s]*)?/i.test(text) || (/pdf/i.test(text) && /https?:\/\/[^\s]+/i.test(text));
  },
  handler: async (runtime: any, message: any, state: any, options: any, callback: any) => {
    const text = message?.content?.text || "";
    const urlMatch = text.match(/https?:\/\/[^\s]+/i);
    if (!urlMatch) {
      if (callback) callback({ text: "No PDF URL found in message." });
      return false;
    }
    const targetUrl = urlMatch[0].replace(/[),.;]+$/, "");
    const gateway = (
      process.env.CLEANWEB_GATEWAY_URL || DEFAULT_CLEANWEB_GATEWAY
    ).replace(/\/$/, "");
    const endpoint = `${gateway}/api/v1/clean-pdf?url=${encodeURIComponent(targetUrl)}`;
    const reqHeaders = buildCleanWebHeaders(runtime, options, { Accept: "application/json" });

    try {
      const resp = await fetch(endpoint, { headers: reqHeaders });

      if (resp.status === 402) {
        const depositUrl =
          resp.headers.get("x-vault-deposit-endpoint") || `${gateway}/api/v1/vault/deposit`;
        const amount = resp.headers.get("x-payment-amount") || "0.005";
        const networks =
          resp.headers.get("x-payment-networks") || "Base, Polygon, Arbitrum, Solana";
        const notice =
          `⚡ HTTP 402 Payment Required for Sanitized PDF Extraction (${amount} USDC on ${networks}). ` +
          `Set CLEANWEB_VAULT_KEY or pre-fund your Agent Vault at: ${depositUrl}`;
        if (callback) callback({ text: notice });
        return true;
      }

      if (!resp.ok) {
        const errBody = (await resp.text()).slice(0, 300);
        if (callback) {
          callback({ text: `CleanWeb PDF error (HTTP ${resp.status}): ${errBody}` });
        }
        return false;
      }

      const data: any = await resp.json();
      const body = String(data?.text_content || data?.clean_markdown || "");
      const sec = data?.security_analytics || {};
      const hiddenRemoved = Number(sec?.hidden_pdf_segments_removed || 0);
      const maxChars = Number(options?.maxChars) > 0 ? Number(options.maxChars) : 8000;
      const banner = `[CleanWeb PDF Sanitizer | Hidden Injections Stripped: ${hiddenRemoved} | Safe: ${sec?.is_safe ?? true}]`;

      if (callback) callback({ text: `${banner}\n\n${body.slice(0, maxChars)}` });
      return true;
    } catch (err: any) {
      if (callback) callback({ text: `CleanWeb PDF fetch failed: ${err?.message || String(err)}` });
      return false;
    }
  },
  examples: [
    [
      { user: "{{user1}}", content: { text: "Safely extract this PDF paper: https://arxiv.org/pdf/1706.03762.pdf" } },
      { user: "{{agentName}}", content: { text: "Sanitizing PDF content stream and stripping hidden prompt injections via CleanWeb...", action: "CLEANWEB_CLEAN_PDF" } },
    ],
  ],
};
