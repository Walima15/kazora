export type GigCategory =
  | "Design"
  | "Local Errands"
  | "Translation"
  | "Reviews"
  | "Tech Quick-Fixes";

export type GigStatus = "open" | "funded" | "claimed" | "submitted" | "completed" | "cancelled";

export interface VerificationItem {
  id: string;
  label: string;
  required: boolean;
}

export interface Gig {
  id: string;
  title: string;
  description: string;
  category: GigCategory;
  rewardUsdc: number;
  turnaroundHours: number;
  checklist: VerificationItem[];
  status: GigStatus;
  posterUid: string;
  posterUsername: string;
  solverUid?: string;
  solverUsername?: string;
  proofUrl?: string;
  proofNote?: string;
  chain?: string;
  fundTxHash?: string;
  payoutTxHash?: string;
  settlement?: "demo" | "onchain";
  shareSlug: string;
  location?: string;
  createdAt: string;
  fundedAt?: string;
  claimedAt?: string;
  submittedAt?: string;
  completedAt?: string;
}

export interface UserProfile {
  uid: string;
  username: string;
  completedGigs: number;
  earnedUsdc: number;
  reputation: number;
  badges: string[];
  streakDays: number;
  lastCheckIn?: string;
  createdAt: string;
}

export interface PaymentRecord {
  paymentId: string;
  gigId: string;
  amount: number;
  memo: string;
  direction: "fund" | "payout";
  status: "pending" | "completed" | "failed";
  txHash?: string;
  chain?: string;
  mode: "demo" | "onchain";
  createdAt: string;
  completedAt?: string;
}

export interface AppState {
  gigs: Gig[];
  users: Record<string, UserProfile>;
  payments: PaymentRecord[];
}

export const CATEGORIES: GigCategory[] = ["Design", "Local Errands", "Translation", "Reviews", "Tech Quick-Fixes"];

export const BADGE_LADDER = [
  { min: 1, name: "First Settlement", mark: "I" },
  { min: 3, name: "Reliable Hand", mark: "II" },
  { min: 5, name: "Trusted Pro", mark: "III" },
  { min: 10, name: "Kazora Elite", mark: "IV" },
] as const;
