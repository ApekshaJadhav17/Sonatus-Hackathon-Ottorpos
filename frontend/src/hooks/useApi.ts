import { useQuery } from "@tanstack/react-query";
import {
  getLinks,
  getSimilarLinks,
  getPairwiseCloseness,
  healthCheck,
  getEvents,
  getUpcomingEvents,
} from "../services/api";

// Get all links
export const useLinks = () => {
  return useQuery({
    queryKey: ["links"],
    queryFn: getLinks,
    refetchInterval: 30000, // Refetch every 30 seconds to check for updated Google Docs
    refetchIntervalInBackground: true, // Continue refetching when tab is not active
  });
};

// Get similar links for a specific link
export const useSimilarLinks = (linkId: string) => {
  return useQuery({
    queryKey: ["similarLinks", linkId],
    queryFn: () => getSimilarLinks(linkId),
    enabled: !!linkId,
  });
};

// Get pairwise closeness data
export const usePairwiseCloseness = () => {
  return useQuery({
    queryKey: ["pairwiseCloseness"],
    queryFn: getPairwiseCloseness,
  });
};

// Health check
export const useHealthCheck = () => {
  return useQuery({
    queryKey: ["health"],
    queryFn: healthCheck,
  });
};

// Get all events
export const useEvents = () => {
  return useQuery({
    queryKey: ["events"],
    queryFn: getEvents,
    refetchInterval: 30000, // Refetch every 30 seconds
    refetchIntervalInBackground: true,
  });
};

// Get upcoming events
export const useUpcomingEvents = () => {
  return useQuery({
    queryKey: ["upcomingEvents"],
    queryFn: getUpcomingEvents,
    refetchInterval: 30000, // Refetch every 30 seconds
    refetchIntervalInBackground: true,
  });
};
