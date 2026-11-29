import { defaultBranch, headCommit, normalizeRepoUrl, repoDisplayName, RepositoryInputError, validateBranch } from "@/server/git";
import { failure, json, readJsonObject, withUser } from "@/server/http";
import { createRepository, listRepositories, repositorySummary as summary } from "@/server/repositories";

/** Repositories connected by the signed-in account, with their latest scans. */
export async function GET(): Promise<Response> {
  return withUser(async (user) => {
    const repos = await listRepositories(user.id);
    return json(await Promise.all(repos.map(summary)));
  });
}

/** Connects a repository after checking with `git ls-remote` that it and the branch exist. */
export async function POST(request: Request): Promise<Response> {
  const body = await readJsonObject(request);
  if (typeof body?.url !== "string" || (body.branch !== undefined && body.branch !== null && typeof body.branch !== "string")) {
    return failure("invalid_body", 400);
  }
  return withUser(async (user) => {
    let url: string;
    let branch: string;
    try {
      url = normalizeRepoUrl(body.url as string);
      const requested = typeof body.branch === "string" ? body.branch.trim() : "";
      branch = requested ? validateBranch(requested) : await defaultBranch(url);
      await headCommit(url, branch);
    } catch (error) {
      if (error instanceof RepositoryInputError) return failure("rejected", 422, error.message);
      throw error;
    }
    const created = await createRepository({ ownerId: user.id, name: repoDisplayName(url), url, branch });
    if (created === "duplicate") return failure("rejected", 409, "Ce dépôt est déjà connecté.");
    return json(await summary(created), 201);
  });
}
