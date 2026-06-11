// Frontend-only config (ESM). Backend uses main.js (CommonJS).
export const appVersion = 'v1.0.7.1 T1'

// API base URL.
// - Empty string in dev → requests stay relative and go through Vite's proxy to localhost:5001.
// - In production, set VITE_API_BASE_URL to the deployed backend origin (e.g. https://api.aaswad.in).
//   If unset, requests stay relative and are served from the same Express server.
export const BASE_URL = import.meta.env?.VITE_API_BASE_URL || ''
