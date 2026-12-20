import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanWebPlugin,
  scrapeWebAction,
  cleanPdfAction,
  cleanWebIntelligenceProvider,
  resolveVaultKey,
  buildCleanWebHeaders,
} from "../dist/index.js";

test("resolveVaultKey supports CLEANWEB_VAULT_KEY, AGENT_VAULT_KEY, and X402_VAULT_KEY", () => {
  const runtimeWithCleanweb = {
    getSetting: (k) => (k === "CLEANWEB_VAULT_KEY" ? "vk_cleanweb_123" : undefined),
  };
  assert.equal(resolveVaultKey(runtimeWithCleanweb), "vk_cleanweb_123");

  const runtimeWithAgent = {
    getSetting: (k) => (k === "AGENT_VAULT_KEY" ? "vk_agent_456" : undefined),
  };
  assert.equal(resolveVaultKey(runtimeWithAgent), "vk_agent_456");

  const headers = buildCleanWebHeaders(runtimeWithCleanweb, { idempotencyKey: "idem-01" });
  assert.equal(headers["X-Vault-Key"], "vk_cleanweb_123");
  assert.equal(headers["X-Idempotency-Key"], "idem-01");
  assert.ok(headers["X-Request-ID"].startsWith("eliza-cw-"));
});

test("cleanWebPlugin registers both CLEANWEB_SCRAPE and CLEANWEB_CLEAN_PDF actions", () => {
  const names = cleanWebPlugin.actions.map((a) => a.name);
  assert.deepEqual(names, ["CLEANWEB_SCRAPE", "CLEANWEB_CLEAN_PDF"]);
});

test("scrapeWebAction forwards CLEANWEB_VAULT_KEY and handles 200 and 402 cleanly", async () => {
  const origFetch = globalThis.fetch;
  let capturedHeaders = null;

  globalThis.fetch = async (url, init) => {
    capturedHeaders = init?.headers;
    return new Response("# Clean Title\n\n| Col | Val |\n| --- | --- |\n| A | 1 |", {
      status: 200,
      headers: { "x-token-compression": "89%" },
    });
  };

  try {
    let reply = null;
    const runtime = {
      character: { name: "AlphaScout" },
      getSetting: (k) => (k === "CLEANWEB_VAULT_KEY" ? "vk_paid_999" : undefined),
    };
    const ok = await scrapeWebAction.handler(
      runtime,
      { content: { text: "Check https://example.com/report." } },
      {},
      {},
      (msg) => {
        reply = msg;
      }
    );
    assert.equal(ok, true);
    assert.equal(capturedHeaders["X-Vault-Key"], "vk_paid_999");
    assert.ok(reply.text.includes("89% Token Compression"));
    assert.ok(reply.text.includes("| Col | Val |"));

    globalThis.fetch = async () =>
      new Response("Payment Required", {
        status: 402,
        headers: { "x-payment-amount": "0.001" },
      });

    let reply402 = null;
    const ok402 = await scrapeWebAction.handler(
      runtime,
      { content: { text: "https://example.com/paid" } },
      {},
      {},
      (msg) => {
        reply402 = msg;
      }
    );
    assert.equal(ok402, true);
    assert.ok(reply402.text.includes("HTTP 402 Payment Required"));
    assert.ok(reply402.text.includes("/api/v1/bazaar/clean-web"));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("cleanPdfAction validates PDF URLs and surfaces hidden injection telemetry", async () => {
  assert.equal(
    await cleanPdfAction.validate({}, { content: { text: "Read https://arxiv.org/pdf/1706.03762.pdf" } }),
    true
  );

  const origFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        text_content: "Attention Is All You Need",
        security_analytics: { hidden_pdf_segments_removed: 2, is_safe: false },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );

  try {
    let reply = null;
    const ok = await cleanPdfAction.handler(
      {},
      { content: { text: "Sanitize https://arxiv.org/pdf/1706.03762.pdf" } },
      {},
      {},
      (msg) => {
        reply = msg;
      }
    );
    assert.equal(ok, true);
    assert.ok(reply.text.includes("Hidden Injections Stripped: 2"));
    assert.ok(reply.text.includes("Attention Is All You Need"));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("cleanWebIntelligenceProvider exposes updated D'CENT treasury and Bazaar endpoint", async () => {
  const info = await cleanWebIntelligenceProvider.get({}, {}, {});
  assert.equal(info.treasuryRecipientSolana, "G7doJyFj1tw2mTpApCoyeCPqA3QzyuuKwKNAZvzLErsT");
  assert.equal(info.treasuryRecipientEvm, "0xEbA2821B8E37eb5a231c074345c991Cb1F139920");
  assert.ok(info.bazaarEndpoint.endsWith("/api/v1/bazaar/clean-web"));
  assert.ok(info.remoteSseMcp.endsWith("/sse"));
});
