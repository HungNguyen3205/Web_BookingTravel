import type { DocNode } from "./doc";

/** Shapes shared by the studio's server and browser code. */
export type ArticleStatus = "draft" | "pending" | "published" | "archived";
export type ArticleSeo = { title?: string; description?: string; canonical?: string; shareAssetId?: string | null; noindex?: boolean };

export const articleLocales = { vi: "Tiếng Việt", en: "English", ko: "한국어" } as const;
export type ArticleLocale = keyof typeof articleLocales;

/** Everything a revision keeps — and what the public sees once that revision is published. */
export type ArticleData = {
  title: string;
  slug: string;
  excerpt: string;
  coverAssetId: string | null;
  contentJson: DocNode;
  schemaVersion: number;
  category: string;
  tags: string[];
  author: string;
  seo: ArticleSeo;
};

export type BrandSettings = {
  font: string;
  headingFont: string;
  textColor: string;
  headingColor: string;
  accentColor: string;
  buttonColor: string;
  buttonTextColor: string;
  buttonStyle: "solid" | "outline" | "pill";
  spacing: "compact" | "normal" | "airy";
  radius: number;
  fontSize: number;
  toc: boolean;
  /** brand notes the AI may use: who we are, tone, facts allowed */
  profile: string;
};

export type AssetView = {
  id: string;
  filename: string;
  alt: string;
  width: number;
  height: number;
  smWidth: number;
  isPublic: boolean;
  createdAt: string;
};

export type Perm = "read" | "write" | "media" | "ai" | "publish" | "manage";

export const statusLabels: Record<ArticleStatus, string> = { draft: "Nháp", pending: "Chờ duyệt", published: "Đã xuất bản", archived: "Lưu trữ" };
