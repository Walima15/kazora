# Kazora — Local work, settled in USDC

Kazora is a micro-gig and local-services marketplace where every reward is locked in **USDC escrow** before work starts and released to the solver only when the poster approves the proof. Built for small businesses and freelancers in emerging markets (starting with Lusaka, Zambia) where unpaid work and fear of paying up front block everyday hiring.

**Networks:** Arbitrum Sepolia (default) and Base Sepolia, using Circle's official testnet USDC.

## Features
- Marketplace with category filters and search, live escrow ledger
- Post a gig and lock USDC in escrow (`approve` + `fund`) in one flow
- Claim, submit proof, checklist-gated poster release
- Profile with settled gigs, USDC earned, reputation, daily streak and badge ladder
- **Network** page: live RPC health (chain ID, block, latency, USDC contract) and an on-chain USDC transfer verifier
- Judge Demo Mode: the full flow with poster/solver demo identities and clearly labeled simulated hashes, no wallet or testnet funds needed
- Privacy policy at `/privacy`

## Smart contract
`contracts/KazoraEscrow.sol`: `fund(gigId, amount, deadline)`, `release(gigId, solver)` (poster only), `refund(gigId)` (poster, after deadline). No admin keys, no upgradability, reentrancy-guarded, custom errors. Tests compile it with solc 0.8.26 and check the selectors the frontend encodes.

## How settlement is verified
The server never trusts the client. In on-chain mode it reads the transaction receipt from the public RPC and requires a successful USDC `Transfer` from poster → escrow (funding) or escrow → solver (payout) of at least the reward.

| Chain | Chain ID | USDC |
| --- | --- | --- |
| Arbitrum Sepolia | 421614 | 0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d |
| Base Sepolia | 84532 | 0x036CbD53842c5426634e7929541eC2318f3dCF7e |

## Storage
Netlify Blobs (store `kazora-data`, strong consistency) with unpatched `fetch`, a 3 s deadline and a 15 s circuit-breaker fallback; local JSON file in dev and tests.

## Develop
```
npm install
npm test            # KAZORA_LIVE_RPC=1 npm test also verifies a real Arbitrum Sepolia USDC transfer
npm run build
npm run dev
```

## Going on-chain
Deploy `KazoraEscrow` with the chain's USDC address as the constructor argument (testnet ETH from a free faucet), then set `NEXT_PUBLIC_KAZORA_ESCROW_ARBITRUM_SEPOLIA` (and/or the Base variable). That chain switches from Judge Demo Mode to verified on-chain settlement automatically.
