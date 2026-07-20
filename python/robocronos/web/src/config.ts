import { createSignal } from "solid-js";

export interface AppConfig {
  replayEnabled: boolean;
}

const [authenticated, setAuthenticated] = createSignal(false);
const [authEnabled, setAuthEnabled] = createSignal(false);

export const CONFIG: AppConfig = {
  get replayEnabled(): boolean {
    return authenticated();
  },
};

export const isAuthEnabled = authEnabled;

export async function login(token?: string): Promise<boolean> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const response = await fetch("/api/login", {
      headers,
      credentials: "same-origin",
    });
    if (!response.ok) {
      if (response.status === 401) setAuthEnabled(true);
      return false;
    }
    const body = (await response.json()) as { auth_enabled?: boolean };
    const enabled = body.auth_enabled !== false;
    setAuthEnabled(enabled);
    setAuthenticated(enabled);
    return true;
  } catch {
    return false;
  }
}

export const POLL_INTERVAL_MS = 3000;
