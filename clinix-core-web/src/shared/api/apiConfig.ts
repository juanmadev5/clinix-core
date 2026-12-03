const DEFAULT_API_BASE_URL = 'http://localhost:5002'

/**
 * Base URL every API request is issued against - overridable via `VITE_API_BASE_URL` (see
 * .env.example) so a build can target a different running backend instance without a code
 * change. Falls back to clinix-core-server's own local dev port (its launchSettings.json).
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL
