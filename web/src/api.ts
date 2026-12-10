import { getCurrentUserId } from './currentUser';
import type {
  Activity,
  CompanyOption,
  Deal,
  DealDetail,
  DealFields,
  DealFilters,
  NewActivity,
  NewDeal,
  PipelineStageSummary,
  ReportsOverview,
  RevenueReport,
  Stage,
  User,
} from './types';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Sends JSON to the API and returns the parsed response. A failed request throws an ApiError
// with the message from the server's { error: { code, message } } body.
async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const userId = getCurrentUserId();
  if (userId !== null) headers['X-User-Id'] = String(userId);
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error?.message ?? `The request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }
  return data;
}

// The API rejects empty query values, so filters that are not set are left out.
function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(name, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const listUsers = () => request<User[]>('/users');
export const listStages = () => request<Stage[]>('/stages');
export const listCompanies = () => request<CompanyOption[]>('/companies');

export const listDeals = (filters: DealFilters) => request<Deal[]>(`/deals${toQuery(filters)}`);
export const getDeal = (id: number) => request<DealDetail>(`/deals/${id}`);
export const createDeal = (deal: NewDeal) => request<DealDetail>('/deals', 'POST', deal);
export const updateDeal = (id: number, changes: Partial<DealFields>) =>
  request<DealDetail>(`/deals/${id}`, 'PATCH', changes);
export const moveDeal = (id: number, stageId: number) =>
  request<DealDetail>(`/deals/${id}/move`, 'POST', { stageId });
export const addActivity = (dealId: number, activity: NewActivity) =>
  request<Activity>(`/deals/${dealId}/activities`, 'POST', activity);

export const getPipelineSummary = () => request<PipelineStageSummary[]>('/pipeline/summary');
export const getReportsOverview = () => request<ReportsOverview>('/reports/overview');
export const getRevenueReport = (year?: number) =>
  request<RevenueReport>(`/reports/revenue${toQuery({ year })}`);
