import type { Metadata } from "next";
import { NewOrg, OrgCard } from "@/components/blog/admin/settings";
import { StudioShell } from "@/components/blog/admin/shell";
import { isSystemAdmin } from "@/lib/blog/access";
import { orgMembers } from "@/lib/blog/sites";

export const metadata: Metadata = { title: "Khách hàng & thành viên" };

export default function TeamPage() {
  return (
    <StudioShell perm={null}>
      {async ({ user, orgs }) => {
        const views = await Promise.all(orgs.map(async (o) => ({ id: o.id, name: o.name, ...(await orgMembers(user, o.id)) })));
        return (
          <>
            {isSystemAdmin(user) && <NewOrg />}
            <div className="grid items-start gap-6 xl:grid-cols-2">
              {views.map((o) => (
                <OrgCard key={o.id} org={o} />
              ))}
            </div>
          </>
        );
      }}
    </StudioShell>
  );
}
