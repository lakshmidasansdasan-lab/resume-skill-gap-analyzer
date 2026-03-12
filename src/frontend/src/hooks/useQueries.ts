import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AnalysisRecord, SkillCategory } from "../backend.d";
import { useActor } from "./useActor";

export function useSkillTaxonomy() {
  const { actor, isFetching } = useActor();
  return useQuery<SkillCategory[]>({
    queryKey: ["skillTaxonomy"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSkillTaxonomy();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 10,
  });
}

export function useAnalysisRecords() {
  const { actor, isFetching } = useActor();
  return useQuery<AnalysisRecord[]>({
    queryKey: ["analysisRecords"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAnalysisRecords();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveAnalysis() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (record: AnalysisRecord) => {
      if (!actor) throw new Error("Not connected");
      await actor.saveAnalysisRecord(record);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysisRecords"] });
    },
  });
}

export function useDeleteAnalysis() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (recordId: string) => {
      if (!actor) throw new Error("Not connected");
      await actor.deleteAnalysisRecord(recordId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analysisRecords"] });
    },
  });
}
