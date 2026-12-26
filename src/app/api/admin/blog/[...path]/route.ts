import { getCurrentUser } from "@/lib/auth/dal";
import { hooks } from "@/lib/blog/hooks";
import { handleStudio } from "@/lib/blog/studio-api";

/** Blog Studio screens → server. Outside /admin so the proxy does not buffer photo uploads. Permissions: lib/blog/studio-api. */
async function handle(request: Request, ctx: RouteContext<"/api/admin/blog/[...path]">) {
  return handleStudio(request, (await ctx.params).path, await getCurrentUser(), hooks);
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
