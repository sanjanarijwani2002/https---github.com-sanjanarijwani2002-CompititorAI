import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
    baseURL: API,
    headers: { "Content-Type": "application/json" },
});

// Competitors
export const listCompetitors = () => api.get("/competitors").then((r) => r.data);
export const createCompetitor = (payload) => api.post("/competitors", payload).then((r) => r.data);
export const updateCompetitor = (id, payload) => api.patch(`/competitors/${id}`, payload).then((r) => r.data);
export const deleteCompetitor = (id) => api.delete(`/competitors/${id}`).then((r) => r.data);
export const getCompetitor = (id) => api.get(`/competitors/${id}`).then((r) => r.data);
export const getSnapshots = (id, limit = 30) =>
    api.get(`/competitors/${id}/snapshots`, { params: { limit } }).then((r) => r.data);

// Digests
export const listDigests = (limit = 30) => api.get("/digests", { params: { limit } }).then((r) => r.data);
export const getLatestDigest = () => api.get("/digests/latest").then((r) => r.data);
export const getDigestByDate = (date) => api.get(`/digests/${date}`).then((r) => r.data);

// Pipeline
export const runNow = () => api.post("/run-now").then((r) => r.data);
export const getSchedulerStatus = () => api.get("/scheduler/status").then((r) => r.data);

// Settings
export const getSettings = () => api.get("/settings").then((r) => r.data);
export const patchSettings = (payload) => api.patch("/settings", payload).then((r) => r.data);
