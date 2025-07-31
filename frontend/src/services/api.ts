import axios from "axios";

const BASE_URL = "http://127.0.0.1:8000";

// Simple API service
export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

// Get all links
export const getLinks = async () => {
  const response = await api.get("/links");
  return response.data;
};

// Get similar links
export const getSimilarLinks = async (linkId: string) => {
  const response = await api.get(`/similar/${linkId}`);
  return response.data;
};

// Get pairwise closeness data
export const getPairwiseCloseness = async () => {
  const response = await api.get("/pairwise_closeness");
  return response.data;
};

// Health check
export const healthCheck = async () => {
  const response = await api.get("/");
  return response.data;
};

// Get all events
export const getEvents = async () => {
  const response = await api.get("/events");
  return response.data;
};

// Get upcoming events
export const getUpcomingEvents = async () => {
  const response = await api.get("/upcoming_events");
  return response.data;
};
