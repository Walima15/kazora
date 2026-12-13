import type { Gig, UserProfile } from "./types";

/** Demo identities used by Judge Demo Mode (no wallet or testnet funds needed). */
export const DEMO_POSTER = { uid: "0xa11ce00000000000000000000000000000a11ce1", username: "amara_studio" };
export const DEMO_SOLVER = { uid: "0xb0b0000000000000000000000000000000b0b002", username: "lombe_fixes" };
const CHANDA = { uid: "0xc4a7da0000000000000000000000000000c4a7d3", username: "chanda_creative" };

const today = () => new Date().toISOString().slice(0, 10);

export const SEED_USERS: UserProfile[] = [
  { ...DEMO_POSTER, completedGigs: 4, earnedUsdc: 61, reputation: 92, badges: ["First Settlement", "Reliable Hand"], streakDays: 3, lastCheckIn: today(), createdAt: "2026-12-01T08:00:00.000Z" },
  { ...DEMO_SOLVER, completedGigs: 7, earnedUsdc: 118, reputation: 88, badges: ["First Settlement", "Reliable Hand", "Trusted Pro"], streakDays: 5, lastCheckIn: today(), createdAt: "2026-11-20T08:00:00.000Z" },
  { ...CHANDA, completedGigs: 2, earnedUsdc: 24, reputation: 76, badges: ["First Settlement"], streakDays: 1, lastCheckIn: today(), createdAt: "2026-12-05T08:00:00.000Z" },
];

const demo = (n: string) => "0xde" + n.padStart(62, "0");

export const SEED_GIGS: Gig[] = [
  {
    id: "gig-seed-001", title: "Redesign my shop flyer (A5)",
    description: "Clean A5 flyer for a Lusaka grocery stall with price callouts and a WhatsApp number. Deliver PNG + print-ready PDF.",
    category: "Design", rewardUsdc: 18, turnaroundHours: 24, location: "Lusaka · Remote OK",
    checklist: [
      { id: "c1", label: "PNG preview uploaded", required: true },
      { id: "c2", label: "Print-ready PDF linked", required: true },
      { id: "c3", label: "WhatsApp number included", required: true },
    ],
    status: "funded", posterUid: CHANDA.uid, posterUsername: CHANDA.username, shareSlug: "shop-flyer-a5",
    chain: "arbitrum-sepolia", settlement: "demo", fundTxHash: demo("1001"),
    createdAt: "2026-12-10T10:00:00.000Z", fundedAt: "2026-12-10T10:05:00.000Z",
  },
  {
    id: "gig-seed-002", title: "Pick up a parcel on Cairo Road",
    description: "Collect a small package from PostNet Cairo Road and drop it at Woodlands Mall. Photo proof at pickup and delivery.",
    category: "Local Errands", rewardUsdc: 9, turnaroundHours: 6, location: "Lusaka CBD",
    checklist: [
      { id: "c1", label: "Pickup photo", required: true },
      { id: "c2", label: "Delivery photo with landmark", required: true },
    ],
    status: "funded", posterUid: CHANDA.uid, posterUsername: CHANDA.username, shareSlug: "cairo-road-parcel",
    chain: "arbitrum-sepolia", settlement: "demo", fundTxHash: demo("1002"),
    createdAt: "2026-12-11T07:30:00.000Z", fundedAt: "2026-12-11T07:32:00.000Z",
  },
  {
    id: "gig-seed-003", title: "Translate a product blurb EN → Nyanja",
    description: "About 120 words for a stablecoin wallet landing page. Friendly, natural phrasing for first-time users.",
    category: "Translation", rewardUsdc: 12, turnaroundHours: 12, location: "Remote",
    checklist: [
      { id: "c1", label: "Nyanja text pasted", required: true },
      { id: "c2", label: "Natural phrasing (not literal)", required: true },
    ],
    status: "claimed", posterUid: DEMO_POSTER.uid, posterUsername: DEMO_POSTER.username,
    solverUid: CHANDA.uid, solverUsername: CHANDA.username, shareSlug: "nyanja-product-blurb",
    chain: "arbitrum-sepolia", settlement: "demo", fundTxHash: demo("1003"),
    createdAt: "2026-12-09T14:00:00.000Z", fundedAt: "2026-12-09T14:02:00.000Z", claimedAt: "2026-12-11T09:00:00.000Z",
  },
  {
    id: "gig-seed-004", title: "Mystery-shop 3 Kabulonga cafés",
    description: "Visit three cafés, rate service and cleanliness, and share short notes with a photo of each receipt.",
    category: "Reviews", rewardUsdc: 15, turnaroundHours: 8, location: "Kabulonga, Lusaka",
    checklist: [
      { id: "c1", label: "Three review notes", required: true },
      { id: "c2", label: "Receipt photo per café", required: false },
    ],
    status: "funded", posterUid: DEMO_POSTER.uid, posterUsername: DEMO_POSTER.username, shareSlug: "cafe-mystery-shop",
    chain: "arbitrum-sepolia", settlement: "demo", fundTxHash: demo("1004"),
    createdAt: "2026-12-11T16:00:00.000Z", fundedAt: "2026-12-11T16:01:00.000Z",
  },
  {
    id: "gig-seed-005", title: "Fix a broken SPA redirect on Netlify",
    description: "Next.js app 404s on refresh. Need a working netlify.toml snippet and a two-line explanation.",
    category: "Tech Quick-Fixes", rewardUsdc: 25, turnaroundHours: 4, location: "Remote",
    checklist: [
      { id: "c1", label: "Working redirect snippet", required: true },
      { id: "c2", label: "Short explanation", required: true },
    ],
    status: "submitted", posterUid: DEMO_POSTER.uid, posterUsername: DEMO_POSTER.username,
    solverUid: DEMO_SOLVER.uid, solverUsername: DEMO_SOLVER.username,
    proofUrl: "https://gist.github.com/example/netlify-spa-fix",
    proofNote: "Added the /* → /index.html 200 rewrite, redeployed, and confirmed refresh works on every route.",
    shareSlug: "netlify-spa-fix", chain: "arbitrum-sepolia", settlement: "demo", fundTxHash: demo("1005"),
    createdAt: "2026-12-08T11:00:00.000Z", fundedAt: "2026-12-08T11:03:00.000Z", claimedAt: "2026-12-08T12:00:00.000Z", submittedAt: "2026-12-08T15:00:00.000Z",
  },
  {
    id: "gig-seed-006", title: "Logo mark for a kids' stablecoin comic",
    description: "Simple two-colour logo for an illustrated kids' course about digital dollars. Square and horizontal versions.",
    category: "Design", rewardUsdc: 40, turnaroundHours: 48, location: "Remote",
    checklist: [
      { id: "c1", label: "Square PNG", required: true },
      { id: "c2", label: "Horizontal PNG", required: true },
      { id: "c3", label: "SVG source", required: false },
    ],
    status: "funded", posterUid: CHANDA.uid, posterUsername: CHANDA.username, shareSlug: "kids-comic-logo",
    chain: "base-sepolia", settlement: "demo", fundTxHash: demo("1006"),
    createdAt: "2026-12-12T08:00:00.000Z", fundedAt: "2026-12-12T08:05:00.000Z",
  },
];
