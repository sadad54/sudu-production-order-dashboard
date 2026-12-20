/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  /** Throwaway demo accounts shown on the sign-in screen; must match the API's SEED_* values. */
  readonly VITE_DEMO_MANAGER_USERNAME?: string;
  readonly VITE_DEMO_MANAGER_PASSWORD?: string;
  readonly VITE_DEMO_VIEWER_USERNAME?: string;
  readonly VITE_DEMO_VIEWER_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
