cd ~/danangdriverguide && bash deploy.sh

## Lưu ý khi triển khai Blog Studio

- Migration `0016_blog_studio.sql` và `0017_blog_translations.sql` được `deploy.sh` áp tự động. Migration chỉ thêm bảng và vai trò, không sửa bài hay booking cũ.
- Ảnh blog nằm **ngoài** thư mục code: mặc định ở `blog-media` cạnh `PGLITE_DIR` (ví dụ `~/dndata/blog-media`). Không xóa thư mục này khi dọn dung lượng.
- Nếu dùng `DATABASE_URL`, `.env` phải có `BLOG_MEDIA_DIR` là đường dẫn tuyệt đối, hoặc `BLOG_STORAGE=s3`.
- Khôi phục dữ liệu cần cả database lẫn `blog-media`. Xem [docs/blog-studio.md](docs/blog-studio.md), mục 11.
