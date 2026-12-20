import { scrapeWebAction, cleanPdfAction } from "./actions/scrape.js";
import { cleanWebIntelligenceProvider } from "./providers/intelligence.js";
import { groundTruthSignalEvaluator } from "./evaluators/signal.js";

export const cleanWebPlugin = {
  name: "cleanweb",
  description:
    "CleanWeb Studio v1.0.4 — 87% Token Reduction, Hidden White-Text PDF & NFKC Prompt-Injection Defense, and Multi-Chain x402 USDC Micropayments for ElizaOS",
  actions: [scrapeWebAction, cleanPdfAction],
  providers: [cleanWebIntelligenceProvider],
  evaluators: [groundTruthSignalEvaluator],
  services: [],
};

export default cleanWebPlugin;
export * from "./actions/scrape.js";
export * from "./providers/intelligence.js";
export * from "./evaluators/signal.js";
