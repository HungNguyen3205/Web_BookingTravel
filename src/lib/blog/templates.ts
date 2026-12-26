import { figure, heading, para, type DocNode } from "./doc";

export type TemplateView = { id: string; name: string; description: string; contentJson: DocNode; builtin: boolean };

const list = (type: "bulletList" | "orderedList", items: string[]): DocNode => ({
  type,
  ...(type === "orderedList" ? { attrs: { start: 1 } } : {}),
  content: items.map((i) => ({ type: "listItem", content: [para(i)] })),
});
const note = (tone: string, ...content: DocNode[]): DocNode => ({ type: "callout", attrs: { tone }, content });
const cta = (label: string, text: string): DocNode => ({ type: "cta", attrs: { label, url: "", note: text, align: "center" } });
const cell = (type: string, value: string): DocNode => ({ type, attrs: { colspan: 1, rowspan: 1 }, content: [para(value)] });
const table = (head: string[], rows: string[][]): DocNode => ({
  type: "table",
  content: [{ type: "tableRow", content: head.map((h) => cell("tableHeader", h)) }, ...rows.map((r) => ({ type: "tableRow", content: r.map((c) => cell("tableCell", c)) }))],
});
const doc = (...content: DocNode[]): DocNode => ({ type: "doc", content });

/** Built-in layouts. The photo places are suggestions: replace, move or delete them. A fresh copy each time, so place ids never repeat. */
export const builtinTemplates = (): TemplateView[] => [
  {
    id: "seo",
    name: "Bài kiến thức SEO",
    description: "Mở bài, 3 mục kiến thức kèm ảnh, câu hỏi thường gặp, kêu gọi hành động.",
    builtin: true,
    contentJson: doc(
      para("[Mở bài: nêu vấn đề người đọc đang gặp và bài viết sẽ giúp họ điều gì, 2–3 câu.]"),
      heading(2, "[Khái niệm / bối cảnh chính]"),
      para("[Giải thích ngắn gọn, dùng ví dụ thực tế.]"),
      figure({ hint: "Ảnh minh họa cho khái niệm chính" }),
      heading(2, "[Những điểm quan trọng cần biết]"),
      list("bulletList", ["[Điểm 1]", "[Điểm 2]", "[Điểm 3]"]),
      figure({ hint: "Ảnh hoặc sơ đồ cho các điểm quan trọng" }),
      heading(2, "[Cách áp dụng / lựa chọn phù hợp]"),
      para("[Hướng dẫn người đọc áp dụng vào trường hợp của mình.]"),
      note("tip", para("[Mẹo ngắn đáng nhớ nhất của bài.]")),
      heading(2, "Câu hỏi thường gặp"),
      heading(3, "[Câu hỏi 1?]"),
      para("[Trả lời trực tiếp trong 1–3 câu.]"),
      heading(3, "[Câu hỏi 2?]"),
      para("[Trả lời trực tiếp trong 1–3 câu.]"),
      cta("Liên hệ tư vấn", "[Mời người đọc bước tiếp theo.]"),
    ),
  },
  {
    id: "how-to",
    name: "Bài hướng dẫn",
    description: "Chuẩn bị, từng bước có ảnh riêng, lưu ý và kết quả mong đợi.",
    builtin: true,
    contentJson: doc(
      para("[Mở bài: sau bài này người đọc làm được gì, mất bao lâu.]"),
      note("info", para("Cần chuẩn bị"), list("bulletList", ["[Vật dụng / thông tin 1]", "[Vật dụng / thông tin 2]"])),
      heading(2, "Bước 1: [Tên bước]"),
      para("[Mô tả thao tác.]"),
      figure({ hint: "Ảnh thao tác bước 1" }),
      heading(2, "Bước 2: [Tên bước]"),
      para("[Mô tả thao tác.]"),
      figure({ hint: "Ảnh thao tác bước 2" }),
      heading(2, "Bước 3: [Tên bước]"),
      para("[Mô tả thao tác.]"),
      figure({ hint: "Ảnh thao tác bước 3" }),
      note("warning", para("[Lỗi hay gặp và cách tránh.]")),
      heading(2, "Kết quả"),
      para("[Kết quả đúng trông như thế nào.]"),
      cta("Cần hỗ trợ thêm?", "[Cách liên hệ khi gặp khó khăn.]"),
    ),
  },
  {
    id: "event",
    name: "Bài sự kiện / giới thiệu dịch vụ",
    description: "Ảnh mở đầu, bảng thông tin nhanh, điểm nổi bật, nhóm ảnh và nút đăng ký.",
    builtin: true,
    contentJson: doc(
      para("[Mở bài: sự kiện / dịch vụ là gì và dành cho ai.]"),
      figure({ hint: "Ảnh chính của sự kiện / dịch vụ", ratio: "16:9" }),
      heading(2, "Thông tin nhanh"),
      table(["Mục", "Chi tiết"], [["Thời gian", "[cần xác minh: thời gian]"], ["Địa điểm", "[cần xác minh: địa điểm]"], ["Chi phí", "[cần xác minh: chi phí]"]]),
      heading(2, "Điểm nổi bật"),
      list("bulletList", ["[Điểm nổi bật 1]", "[Điểm nổi bật 2]", "[Điểm nổi bật 3]"]),
      {
        type: "gallery",
        attrs: { columns: 3, ratio: "4:3", fit: "cover", items: ["Không gian", "Hoạt động", "Chi tiết"].map((hint) => figure({ hint }).attrs) },
      },
      heading(2, "Cách tham gia"),
      list("orderedList", ["[Bước đăng ký]", "[Xác nhận]", "[Tham gia]"]),
      note("info", para("[Điều cần lưu ý trước khi đăng ký.]")),
      cta("Đăng ký ngay", "[Lời mời ngắn.]"),
    ),
  },
];
