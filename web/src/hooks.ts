import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';
import { useCurrentUserId } from './currentUser';
import { queryKeys } from './queryKeys';
import type { DealFields, DealFilters, NewActivity, NewDeal, User } from './types';

// Queries

export function useUsers() {
  return useQuery({ queryKey: queryKeys.users, queryFn: () => api.listUsers() });
}

export function useStages() {
  return useQuery({ queryKey: queryKeys.stages, queryFn: () => api.listStages() });
}

export function useCompanies() {
  return useQuery({ queryKey: queryKeys.companies, queryFn: () => api.listCompanies() });
}

// The user chosen under "Signed in as", or the first user when nothing valid is stored.
export function useCurrentUser(): User | undefined {
  const { data: users } = useUsers();
  const id = useCurrentUserId();
  return users?.find((user) => user.id === id) ?? users?.[0];
}

export function useDeals(filters: DealFilters) {
  return useQuery({
    queryKey: queryKeys.deals.list(filters),
    queryFn: () => api.listDeals(filters),
    placeholderData: keepPreviousData,
  });
}

export function useDeal(id: number) {
  return useQuery({ queryKey: queryKeys.deals.detail(id), queryFn: () => api.getDeal(id) });
}

export function usePipelineSummary() {
  return useQuery({
    queryKey: queryKeys.pipelineSummary,
    queryFn: () => api.getPipelineSummary(),
  });
}

export function useReportsOverview() {
  return useQuery({
    queryKey: queryKeys.reports.overview,
    queryFn: () => api.getReportsOverview(),
  });
}

export function useRevenueReport(year: number | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.revenue(year),
    queryFn: () => api.getRevenueReport(year),
    placeholderData: keepPreviousData,
  });
}

// Mutations

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deal: NewDeal) => api.createDeal(deal),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.pipelineSummary });
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useUpdateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: Partial<DealFields> }) =>
      api.updateDeal(id, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.pipelineSummary });
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useMoveDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, stageId }: { id: number; stageId: number }) => api.moveDeal(id, stageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals.all });
    },
  });
}

export function useAddActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ dealId, activity }: { dealId: number; activity: NewActivity }) =>
      api.addActivity(dealId, activity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.deals.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.pipelineSummary });
      queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}
