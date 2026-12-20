import { DEFAULT_CLEANWEB_GATEWAY } from "../actions/scrape.js";

export const cleanWebIntelligenceProvider = {
  get: async (runtime: any, message: any, state: any) => {
    const gateway = (
      process.env.CLEANWEB_GATEWAY_URL || DEFAULT_CLEANWEB_GATEWAY
    ).replace(/\/$/, "");
    return {
      provider: "CleanWeb & A.GRID Global Intelligence (v1.0.4)",
      capabilities: [
        "87% Token Reduced Web Scraping with HTML Table Fidelity",
        "Hidden White-Text (1 1 1 rg), 3 Tr, <2pt, NFKC & Unicode Tag PDF Sanitizer",
        "Coinbase CDP x402 Bazaar & Solana/Base/Polygon/Arbitrum USDC Micropayments",
        "Merkle Proof & EIP-712 Cryptographic Oracle Verification",
      ],
      gatewayUrl: gateway,
      bazaarEndpoint: `${gateway}/api/v1/bazaar/clean-web`,
      remoteSseMcp: `${gateway}/sse`,
      treasuryRecipientSolana: "G7doJyFj1tw2mTpApCoyeCPqA3QzyuuKwKNAZvzLErsT",
      treasuryRecipientEvm: "0xEbA2821B8E37eb5a231c074345c991Cb1F139920",
      tokenMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    };
  },
};
