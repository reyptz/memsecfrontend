import "server-only";

import { execFile } from "node:child_process";

/**
 * Commit resolution with `git ls-remote`, needed because the backend webhook
 * requires an explicit `commit_sha`.
 *
 * The dashboard server itself contacts the remote here, so it must not become
 * an SSRF relay: only https URLs on an explicit host allowlist are accepted
 * (`ALLOWED_REPO_HOSTS`, the same variable the backend reads; defaults to the
 * public forges). The backend re-validates the URL with its own anti-SSRF rules.
 */

const DEFAULT_ALLOWED_HOSTS = ["github.com", "gitlab.com", "bitbucket.org"];
const GIT_TIMEOUT_MS = 30_000;
const SHA_RE = /^[0-9a-f]{40}$/;

export class RepositoryInputError extends Error {}

function allowedHosts(): string[] {
  const raw = process.env.ALLOWED_REPO_HOSTS?.trim();
  const hosts = raw ? raw.split(",") : DEFAULT_ALLOWED_HOSTS;
  return hosts.map((h) => h.trim().toLowerCase().replace(/\.$/, "")).filter(Boolean);
}

/** `https://host/owner/repo[.git]` with no credentials, query or fragment; normalized. */
export function normalizeRepoUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new RepositoryInputError("Saisissez une URL valide, par exemple https://github.com/org/repo.");
  }
  if (url.protocol !== "https:") throw new RepositoryInputError("L'URL doit commencer par https://.");
  if (url.username || url.password) {
    throw new RepositoryInputError("Ne mettez pas d'identifiants dans l'URL.");
  }
  const host = url.hostname.toLowerCase();
  if (!allowedHosts().includes(host) || url.port) {
    throw new RepositoryInputError(`Hôte non autorisé (${host}). Hôtes autorisés : ${allowedHosts().join(", ")}.`);
  }
  // Canonical form without trailing slash or `.git`, so one repository = one entry.
  const path = url.pathname.replace(/\/+$/, "").replace(/\.git$/i, "");
  const segments = path.split("/").filter(Boolean);
  if (segments.length < 2 || segments.some((s) => s === "." || s === ".." || !/^[\w.-]+$/.test(s))) {
    throw new RepositoryInputError("L'URL doit désigner un dépôt, par exemple https://github.com/org/repo.");
  }
  return `https://${host}/${segments.join("/")}`;
}

export function repoDisplayName(url: string): string {
  return new URL(url).pathname.replace(/^\/|\.git$/g, "");
}

function lsRemote(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      "git",
      ["ls-remote", ...args],
      {
        timeout: GIT_TIMEOUT_MS,
        maxBuffer: 4 * 1024 * 1024,
        windowsHide: true,
        // Never prompt for credentials: a private repo must fail fast.
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
      },
      (error, stdout, stderr) => {
        if (!error) return resolve(stdout);
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return reject(new RepositoryInputError("Git n'est pas installé sur le serveur du tableau de bord."));
        }
        if (error.killed) return reject(new RepositoryInputError("Le dépôt n'a pas répondu à temps."));
        const last = String(stderr).trim().split(/\r?\n/).pop() ?? "";
        reject(new RepositoryInputError(`Dépôt injoignable${last ? ` (${last})` : ""}.`));
      },
    );
  });
}

export async function defaultBranch(url: string): Promise<string> {
  const output = await lsRemote(["--symref", url, "HEAD"]);
  const match = output.match(/^ref: refs\/heads\/(\S+)\tHEAD$/m);
  if (!match) throw new RepositoryInputError("Impossible de trouver la branche par défaut du dépôt.");
  return match[1];
}

export function validateBranch(branch: string): string {
  const value = branch.trim();
  // git check-ref-format essentials; also keeps the value safe as an argument.
  if (
    !value ||
    value.length > 200 ||
    value.startsWith("-") ||
    value.includes("..") ||
    /[\s~^:?*[\\\x00-\x1f\x7f]/.test(value) ||
    value.endsWith("/") ||
    value.endsWith(".lock")
  ) {
    throw new RepositoryInputError("Nom de branche invalide.");
  }
  return value;
}

export async function headCommit(url: string, branch: string): Promise<string> {
  const ref = `refs/heads/${branch}`;
  const output = await lsRemote([url, ref]);
  for (const line of output.split(/\r?\n/)) {
    const [sha, name] = line.split("\t");
    if (name === ref && SHA_RE.test(sha)) return sha;
  }
  throw new RepositoryInputError(`La branche « ${branch} » n'existe pas dans ce dépôt.`);
}
