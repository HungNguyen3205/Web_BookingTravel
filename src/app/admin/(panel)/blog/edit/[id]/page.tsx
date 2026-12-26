import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import "@/components/blog/studio.css";
import { StudioEditor } from "@/components/blog/editor/studio-editor";
import { getCurrentUser } from "@/lib/auth/dal";
import { accessList, BlogError } from "@/lib/blog/access";
import { AI_TASKS, aiStatus } from "@/lib/blog/ai";
import { articleFor, editorView } from "@/lib/blog/articles";
import { localePath } from "@/lib/blog/publication";
import { getBrand } from "@/lib/blog/sites";
import { templatesOf } from "@/lib/blog/studio-api";

export const metadata: Metadata = { title: "Viết bài" };

type Props = PageProps<"/admin/blog/edit/[id]">;

/** Suspense sits here and not in the layout: going from one article to the next keeps the layout, so the wait has to be inside the page. */
export default function EditPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="bs-loading">Đang mở trình soạn thảo…</div>}>
      <EditArticle params={params} />
    </Suspense>
  );
}

async function EditArticle({ params }: Pick<Props, "params">) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const { id } = await params;
  const { access, article } = await articleFor(user, id).catch((e) => {
    if (e instanceof BlogError && e.status === 404) notFound();
    throw e;
  });
  const { site } = access;
  const [view, brand, templates, sites] = await Promise.all([editorView(access, article), getBrand(site.id), templatesOf(site.id), accessList(user)]);
  const { profile: _private, ...look } = brand;
  void _private; // the AI's brand notes stay on the server
  return (
    <StudioEditor
      key={`${article.id}:${article.version}`}
      article={view}
      site={{ id: site.id, name: site.name, categories: site.categories, address: site.baseUrl ? site.baseUrl + localePath(site, article.locale) : null }}
      sites={sites.filter((s) => s.perms.has("write")).map((s) => ({ id: s.site.id, name: s.site.name }))}
      brand={{ ...look, profile: "" }}
      templates={templates.map(({ id, name, description, contentJson }) => ({ id, name, description, contentJson }))}
      ai={aiStatus()}
      aiTasks={AI_TASKS}
      canImport={site.isHome}
    />
  );
}
