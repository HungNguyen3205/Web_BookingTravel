/**
 * Sample data for Blog Studio: two customers, three websites, people for each role, photos and articles.
 * Everything is named [MẪU] and invented. For a development database only: npm run blog:demo   (remove again: -- --remove)
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { like } from "drizzle-orm";
import sharp from "sharp";
import { closeDb, db, schema } from "../src/db";
import { hashPassword } from "../src/lib/auth/password";
import type { Access } from "../src/lib/blog/access";
import { createArticle, publishArticle } from "../src/lib/blog/articles";
import { cleanBrand } from "../src/lib/blog/brand";
import { figure, heading, para, type DocNode } from "../src/lib/blog/doc";
import { uploadAsset } from "../src/lib/blog/media";
import { mediaDir } from "../src/lib/blog/storage";

if (process.env.NODE_ENV === "production" && !process.argv.includes("--allow-production")) {
  console.error("Đây là dữ liệu mẫu, không chạy trên máy chủ thật.");
  process.exit(1);
}
const { organizations, sites, users, memberships, siteRoles, brandSettings } = schema;
await db.delete(organizations).where(like(organizations.id, "mau-%")); // sites, articles, photos rows and memberships go with it
await db.delete(users).where(like(users.username, "mau-%"));
for (const id of ["mau-khach-san", "mau-nha-hang", "mau-an-lanh-web"]) rmSync(join(mediaDir(), id), { recursive: true, force: true }); // their photo files on this machine
if (process.argv.includes("--remove")) {
  await closeDb();
  console.log("✓ Đã xóa dữ liệu mẫu và ảnh mẫu.");
  process.exit(0);
}

const password = randomBytes(9).toString("base64url");
await db.insert(organizations).values([
  { id: "mau-bien-xanh", name: "[MẪU] Khách sạn Biển Xanh" },
  { id: "mau-an-lanh", name: "[MẪU] Trung tâm An Lành" },
]);
await db.insert(sites).values([
  { id: "mau-khach-san", organizationId: "mau-bien-xanh", name: "[MẪU] Biển Xanh – Khách sạn", baseUrl: "http://localhost:4100", articlePath: "/bai-viet/{slug}", categories: ["Kinh nghiệm", "Ưu đãi"] },
  { id: "mau-nha-hang", organizationId: "mau-bien-xanh", name: "[MẪU] Biển Xanh – Nhà hàng", baseUrl: "http://localhost:4200", articlePath: "/bai-viet/{slug}", categories: ["Món ngon"] },
  { id: "mau-an-lanh-web", organizationId: "mau-an-lanh", name: "[MẪU] An Lành", baseUrl: "https://an-lanh.example", categories: ["Sức khỏe"] },
]);
await db.insert(brandSettings).values([
  { siteId: "mau-khach-san", settings: cleanBrand({ headingColor: "#0d3b66", accentColor: "#e07a1f", buttonColor: "#b8560f", profile: "[MẪU] Khách sạn ví dụ, không có thật." }) },
  { siteId: "mau-nha-hang", settings: cleanBrand({ font: "Georgia", headingFont: "Georgia", headingColor: "#5a1f14", accentColor: "#c0392b", buttonColor: "#8e2a1e", buttonStyle: "pill" }) },
  { siteId: "mau-an-lanh-web", settings: cleanBrand({ headingColor: "#14532d", accentColor: "#2e9e5b", buttonColor: "#1b7a43", spacing: "airy" }) },
]);
const people = [
  ["mau-quantri-a", "[MẪU] Quản trị Biển Xanh", "mau-bien-xanh", "owner"],
  ["mau-viet-a", "[MẪU] Người viết Biển Xanh", "mau-bien-xanh", "member"],
  ["mau-duyet-a", "[MẪU] Người duyệt Biển Xanh", "mau-bien-xanh", "member"],
  ["mau-quantri-b", "[MẪU] Quản trị An Lành", "mau-an-lanh", "owner"],
] as const;
const hash = hashPassword(password);
await db.insert(users).values(people.map(([username, fullName]) => ({ id: username, username, fullName, passwordHash: hash, role: "blog" as const })));
await db.insert(memberships).values(people.map(([userId, , organizationId, role]) => ({ userId, organizationId, role })));
await db.insert(siteRoles).values([
  { siteId: "mau-khach-san", userId: "mau-viet-a", role: "writer" },
  { siteId: "mau-khach-san", userId: "mau-duyet-a", role: "publisher" },
]);

const all = await db.select().from(sites).where(like(sites.id, "mau-%"));
const access = (id: string): Access => ({ site: all.find((s) => s.id === id)!, perms: new Set(["read", "write", "media", "ai", "publish", "manage"]), userId: null, roleLabel: "" });
/** a drawn picture that says it is a sample */
const picture = async (a: Access, label: string, from: string, to: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/><path d="M0 620 Q300 520 600 620 T1200 620 V800 H0Z" fill="#ffffff55"/><text x="600" y="400" font-family="Arial" font-size="64" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  return (await uploadAsset(a, new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer()), `${label}.png`, `Ảnh mẫu: ${label}`)).id;
};
const table = (rows: string[][]): DocNode => ({ type: "table", content: rows.map((r, i) => ({ type: "tableRow", content: r.map((c) => ({ type: i ? "tableCell" : "tableHeader", content: [para(c)] })) })) });

const hotel = access("mau-khach-san");
const [beach, room, food] = [await picture(hotel, "Ảnh mẫu 1", "#0d3b66", "#3fa7d6"), await picture(hotel, "Ảnh mẫu 2", "#7a3e12", "#e0a458"), await picture(hotel, "Ảnh mẫu 3", "#14532d", "#7bc47f")];
const article = await createArticle(hotel, {
  title: "[MẪU] Chuẩn bị gì cho kỳ nghỉ biển cùng gia đình",
  excerpt: "Bài viết mẫu để xem cách trình bày ảnh, bảng và nút liên hệ.",
  category: "Kinh nghiệm",
  tags: ["gia đình", "biển"],
  author: "[MẪU] Ban biên tập",
  coverAssetId: beach,
  contentJson: {
    type: "doc",
    content: [
      para("Đây là bài viết mẫu. Nội dung chỉ để minh họa cách dàn trang, không phải thông tin thật."),
      heading(2, "Trước chuyến đi"),
      para("Lập danh sách đồ dùng từ vài ngày trước giúp cả nhà không quên thứ quan trọng."),
      figure({ assetId: room, caption: "Ảnh mẫu nằm giữa hai đoạn văn", alt: "Ảnh mẫu", width: 75 }),
      para("Đoạn văn này nằm ngay sau ảnh. Khi lưu, xem trước hay đăng lên website khác, thứ tự vẫn giữ nguyên."),
      heading(2, "Đồ dùng nên mang"),
      table([["Đồ dùng", "Ghi chú"], ["Kem chống nắng", "Bôi lại sau khi tắm"], ["Mũ, áo khoác mỏng", "Cho buổi trưa và tối"]]),
      { type: "callout", attrs: { tone: "tip" }, content: [para("Để đồ hay dùng ở ngăn ngoài của ba lô.")] },
      heading(2, "Trong chuyến đi"),
      { type: "gallery", attrs: { columns: 2, ratio: "4:3", fit: "cover", items: [beach, food].map((assetId, i) => ({ ...figure({ assetId, caption: `Ảnh nhóm ${i + 1}`, alt: "Ảnh mẫu" }).attrs })) } },
      para("Dành thời gian nghỉ giữa các hoạt động để trẻ nhỏ không quá mệt."),
      { type: "cta", attrs: { label: "Xem thêm", url: "https://example.com", note: "Nút mẫu, dẫn tới trang ví dụ.", align: "center" } },
    ],
  },
});
await publishArticle(hotel, article, { confirm: true });
await createArticle(hotel, { title: "[MẪU] Bài đang viết dở", contentJson: { type: "doc", content: [para("Bản nháp: không xuất hiện trên website.")] } });
const clinic = access("mau-an-lanh-web");
await publishArticle(clinic, await createArticle(clinic, { title: "[MẪU] Bài của khách hàng khác", contentJson: { type: "doc", content: [para("Khách hàng Biển Xanh không thể mở bài này.")] } }), { confirm: true });

await closeDb();
console.log(`✓ Dữ liệu mẫu đã sẵn sàng. Đăng nhập /admin/login bằng một trong các tài khoản:\n  ${people.map(([u, n]) => `${u}  (${n})`).join("\n  ")}\n  Mật khẩu chung cho lần chạy này: ${password}`);
process.exit(0);
