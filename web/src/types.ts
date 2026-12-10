// The API contract. The response types mirror server/src/types.ts.

export type StageKind = 'open' | 'won' | 'lost';
export type ActivityType = 'note' | 'call' | 'email' | 'meeting';

export type User = { id: number; name: string; email: string };
export type Stage = {
  id: number;
  name: string;
  position: number;
  probability: number;
  kind: StageKind;
};
export type CompanyOption = { id: number; name: string; contacts: { id: number; name: string }[] };

export type Deal = {
  id: number;
  title: string;
  amountCents: number;
  expectedCloseDate: string | null; // YYYY-MM-DD
  stageEnteredAt: string; // ISO timestamp
  closedAt: string | null; // ISO timestamp
  createdAt: string;
  updatedAt: string;
  company: { id: number; name: string };
  contact: { id: number; name: string } | null;
  owner: { id: number; name: string };
  stage: { id: number; name: string; kind: StageKind };
};

export type Activity = {
  id: number;
  dealId: number;
  type: ActivityType;
  body: string;
  occurredAt: string;
  createdAt: string;
  user: { id: number; name: string };
};

export type DealDetail = Omit<Deal, 'company' | 'contact'> & {
  company: { id: number; name: string; industry: string; website: string | null };
  contact: { id: number; name: string; title: string | null; email: string | null } | null;
  activities: Activity[]; // newest first
};

export type PipelineStageSummary = {
  stageId: number;
  name: string;
  position: number;
  probability: number;
  dealCount: number;
  totalAmountCents: number;
  lastActivityAt: string | null;
};

export type ReportsOverview = {
  openDealCount: number;
  openPipelineCents: number;
  weightedPipelineCents: number;
};

export type RevenueReport = {
  year: number;
  availableYears: number[]; // descending
  months: { month: string; dealsWon: number; revenueCents: number }[]; // '2026-01'..'2026-12'
  totalDealsWon: number;
  totalRevenueCents: number;
};

// Requests

export type DealSort = 'updated_desc' | 'amount_desc' | 'amount_asc' | 'close_date_asc';

export type DealFilters = {
  status?: StageKind;
  stageId?: number;
  ownerId?: number;
  q?: string;
  sort?: DealSort;
};

export type DealFields = {
  title: string;
  ownerId: number;
  stageId: number;
  amountCents: number;
  expectedCloseDate: string | null;
};

export type NewDeal = DealFields & { companyId: number; contactId?: number };

export type NewActivity = { type: ActivityType; body: string };
