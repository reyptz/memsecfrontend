import { failure, json, noContent, withUser } from "@/server/http";
import { deleteRepository, getRepository, repositorySummary } from "@/server/repositories";

type Context = { params: Promise<{ id: string }> };
const ID_RE = /^[0-9a-f]{32}$/;

/** One of the account's repositories, with its latest scans. */
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!ID_RE.test(id)) return failure("not_found", 404);
  return withUser(async (user) => {
    const repo = await getRepository(user.id, id);
    return repo ? json(await repositorySummary(repo)) : failure("not_found", 404, "Dépôt introuvable.");
  });
}

/** Disconnects a repository: removes it and its dashboard scan history (backend reports are untouched). */
export async function DELETE(_request: Request, { params }: Context): Promise<Response> {
  const { id } = await params;
  if (!ID_RE.test(id)) return failure("not_found", 404);
  return withUser(async (user) =>
    (await deleteRepository(user.id, id)) ? noContent() : failure("not_found", 404, "Dépôt introuvable."),
  );
}
