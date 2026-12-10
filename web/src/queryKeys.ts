import type { DealFilters } from './types';

export const queryKeys = {
  users: ['users'] as const,
  stages: ['stages'] as const,
  companies: ['companies'] as const,
  deals: {
    all: ['deals'] as const,
    list: (filters: DealFilters) => ['deals', 'list', filters] as const,
    detail: (id: number) => ['deals', 'detail', id] as const,
  },
  pipelineSummary: ['pipeline', 'summary'] as const,
  reports: {
    all: ['reports'] as const,
    overview: ['reports', 'overview'] as const,
    revenue: (year: number | undefined) => ['reports', 'revenue', year ?? 'latest'] as const,
  },
};
