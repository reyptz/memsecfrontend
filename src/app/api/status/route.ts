import { auditCredentialsConfigured, fetchEngineHealth, webhookSecretConfigured } from "@/server/auditApi";
import { json, withUser } from "@/server/http";

const AUDIT_API_URL = process.env.AUDIT_API_URL ?? "http://127.0.0.1:8000";

/**
 * Integration status shown on the Repositories page: is the audit backend up
 * (`GET /health`), which engines are degraded (`GET /health/engines`), and can
 * the dashboard authenticate to it (API token or webhook secret configured)?
 */
export async function GET(): Promise<Response> {
  return withUser(async () => {
    let backend: "up" | "down" = "down";
    try {
      const response = await fetch(new URL("/health", AUDIT_API_URL), {
        cache: "no-store",
        signal: AbortSignal.timeout(4_000),
      });
      const body: unknown = response.ok ? await response.json() : null;
      if (typeof body === "object" && body !== null && (body as { status?: unknown }).status === "ok") {
        backend = "up";
      }
    } catch {
      backend = "down";
    }
    const engines = backend === "up" ? await fetchEngineHealth() : null;
    return json({
      backend,
      webhookSecret: webhookSecretConfigured(),
      credentials: auditCredentialsConfigured(),
      engines,
    });
  });
}
