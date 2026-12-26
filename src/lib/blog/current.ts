import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/dal";
import { accessList, managedOrgs } from "./access";

export const SITE_COOKIE = "dn_blog_site";

/** The signed-in person and the website they are working on. The cookie is only a wish: it counts when it names a site they may open. */
export async function currentSite() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const [list, orgs] = await Promise.all([accessList(user), managedOrgs(user)]);
  const wish = (await cookies()).get(SITE_COOKIE)?.value;
  const current = list.find((a) => a.site.id === wish) ?? list.find((a) => a.site.isHome) ?? list[0] ?? null;
  return { user, list, orgs, current };
}
export type Current = Awaited<ReturnType<typeof currentSite>>;
