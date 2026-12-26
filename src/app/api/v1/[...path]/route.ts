import { connection } from "next/server";
import { hooks } from "@/lib/blog/hooks";
import { handleV1 } from "@/lib/blog/public-api";
import { publicOrigin } from "@/lib/blog/studio-api";

/** Public HTTP API of the Blog Studio, for customers' websites (server to server). See docs/blog-api.md. */
async function handle(request: Request, ctx: RouteContext<"/api/v1/[...path]">) {
  await connection();
  return handleV1(request, (await ctx.params).path, publicOrigin(request), hooks);
}
export { handle as GET, handle as POST, handle as PATCH };
