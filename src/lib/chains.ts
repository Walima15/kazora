export type ChainKey = "arbitrum-sepolia" | "base-sepolia";

export interface ChainConfig {
  key: ChainKey;
  name: string;
  chainId: number;
  chainIdHex: string;
  rpcUrl: string;
  explorer: string;
  usdc: string;
  nativeSymbol: string;
}

/** Circle's official testnet USDC deployments (6 decimals). */
export const CHAINS: Record<ChainKey, ChainConfig> = {
  "arbitrum-sepolia": {
    key: "arbitrum-sepolia",
    name: "Arbitrum Sepolia",
    chainId: 421614,
    chainIdHex: "0x66eee",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    explorer: "https://sepolia.arbiscan.io",
    usdc: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    nativeSymbol: "ETH",
  },
  "base-sepolia": {
    key: "base-sepolia",
    name: "Base Sepolia",
    chainId: 84532,
    chainIdHex: "0x14a34",
    rpcUrl: "https://sepolia.base.org",
    explorer: "https://sepolia.basescan.org",
    usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    nativeSymbol: "ETH",
  },
};

export function isChainKey(v: unknown): v is ChainKey {
  return v === "arbitrum-sepolia" || v === "base-sepolia";
}

export function defaultChainKey(): ChainKey {
  const v = process.env.NEXT_PUBLIC_KAZORA_CHAIN;
  return isChainKey(v) ? v : "arbitrum-sepolia";
}

export function getChain(key?: string | null): ChainConfig {
  return CHAINS[isChainKey(key) ? key : defaultChainKey()];
}

/** Deployed KazoraEscrow address per chain (optional; demo mode when unset). */
export function escrowAddress(key: ChainKey): string | undefined {
  const v =
    key === "arbitrum-sepolia"
      ? process.env.NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA
      : process.env.NEXT_PUBLIC_KAZORA_ESCROW_BASE_SEPOLIA;
  return v && /^0x[0-9a-fA-F]{40}$/.test(v) ? v : undefined;
}

export function txUrl(chain: ChainConfig, hash: string): string {
  return `${chain.explorer}/tx/${hash}`;
}

export function addressUrl(chain: ChainConfig, addr: string): string {
  return `${chain.explorer}/address/${addr}`;
}

/** A real Arbitrum Sepolia USDC transfer (1.00 USDC) used as a verifier sample. */
export const SAMPLE_TX = {
  chain: "arbitrum-sepolia" as ChainKey,
  hash: "0x0534fb163573d50838d0531cce47497c8108eb4d1530458829fbbc0ed56beb8a",
  from: "0x01e15bc49324e312ec53994bfc0c8f16d55e3e09",
  to: "0x2e1a8e26af809c0d09d80872983577abb8152217",
  amount: 1,
};
