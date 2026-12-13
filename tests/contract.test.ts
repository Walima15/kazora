import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { SELECTORS } from "@/lib/evm";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const solc = require("solc");

describe("KazoraEscrow.sol", () => {
  const source = readFileSync(path.join(__dirname, "../contracts/KazoraEscrow.sol"), "utf8");
  const out = JSON.parse(solc.compile(JSON.stringify({
    language: "Solidity",
    sources: { "KazoraEscrow.sol": { content: source } },
    settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { "*": { "*": ["abi", "evm.methodIdentifiers", "evm.bytecode.object"] } } },
  })));

  it("compiles without errors or warnings", () => {
    expect(out.errors || []).toEqual([]);
    expect(out.contracts["KazoraEscrow.sol"].KazoraEscrow.evm.bytecode.object.length).toBeGreaterThan(100);
  });

  it("matches the selectors the app encodes", () => {
    const ids = out.contracts["KazoraEscrow.sol"].KazoraEscrow.evm.methodIdentifiers;
    expect("0x" + ids["fund(bytes32,uint128,uint64)"]).toBe(SELECTORS.fund);
    expect("0x" + ids["release(bytes32,address)"]).toBe(SELECTORS.release);
    expect("0x" + ids["refund(bytes32)"]).toBe(SELECTORS.refund);
  });
});
