import { createSignal, type JSX, onCleanup, onMount, Show } from "solid-js";

import { Shell } from "./components/shell/Shell";
import { CONFIG, isAuthEnabled, login } from "./config";
import { startPolling, stopPolling } from "./state";

// Thin root. Mounts the shell and keeps the polling lifecycle at the
// always-mounted root (load-bearing: views are pure readers — if
// startPolling/stopPolling moved into a view, switching away would stop the
// shared 3s poll). handleRetry now lives inside each view that owns retry
// buttons (Operations/Activity), reading the shared runTrigger passthrough.
export function App(): JSX.Element {
  const [authReady, setAuthReady] = createSignal(false);

  onMount(() => {
    const bootstrap = async (): Promise<void> => {
      const url = new URL(window.location.href);
      const token = url.searchParams.get("token") ?? undefined;
      const authenticated = await login(token);
      if (token) {
        url.searchParams.delete("token");
        window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
      }
      setAuthReady(true);
      if (authenticated) startPolling();
    };
    void bootstrap();
  });
  onCleanup(() => {
    stopPolling();
  });

  return (
    <Show when={authReady()} fallback={<div class="p-8 text-ink-300">connecting…</div>}>
      <Show when={CONFIG.replayEnabled || !isAuthEnabled()} fallback={<LoginForm onLogin={startPolling} />}>
        <Shell />
      </Show>
    </Show>
  );
}

function LoginForm(props: { onLogin: () => void }): JSX.Element {
  const [token, setToken] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);
  const [submitting, setSubmitting] = createSignal(false);

  const submit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const authenticated = await login(token().trim());
    setSubmitting(false);
    if (authenticated) {
      props.onLogin();
    } else {
      setError("invalid dashboard token");
    }
  };

  return (
    <main class="min-h-screen p-8 flex items-center justify-center">
      <form class="rmp-card w-full max-w-md p-6 flex flex-col gap-4" onSubmit={submit}>
        <h1 class="text-lg text-ink-100">dashboard login</h1>
        <p class="text-sm text-ink-400">Enter the configured dashboard token to continue.</p>
        <input
          type="password"
          autocomplete="current-password"
          placeholder="dashboard token"
          value={token()}
          onInput={(event) => setToken(event.currentTarget.value)}
        />
        <button class="primary" type="submit" disabled={submitting()}>
          {submitting() ? "signing in…" : "sign in"}
        </button>
        <Show when={error()}>
          <p class="text-sm text-err">{error()}</p>
        </Show>
      </form>
    </main>
  );
}
