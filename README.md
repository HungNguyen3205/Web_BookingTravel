# DNDRIVERGUIDE — Booking Travel
Website song ngữ Anh/Việt và hệ thống quản trị tour, xe riêng cho Da Nang Driver-Guide Team. Sử dụng hình ảnh do chủ dự án cung cấp.

## Chạy local
Yêu cầu Node.js 24+ (SQLite tích hợp sẵn, không cần cài dependency).
```bash
ADMIN_USER=admin ADMIN_PASSWORD='replace-with-your-strong-password' npm start
```
Mở http://localhost:3000, Admin tại http://localhost:3000/admin. Biến ADMIN_PASSWORD tối thiểu 12 ký tự chỉ tạo tài khoản quản trị lần đầu. Không lưu mật khẩu trong Git.

## Chức năng
- Trang chủ, danh mục tour/xe, tour miền Trung 5 ngày, liên hệ WhatsApp/Zalo.
- Đặt dịch vụ trực tuyến, lưu booking vào SQLite, tạo mã xác nhận yêu cầu.
- Admin: dashboard, booking, tour, transfer, điều phối, xe, tài xế, CRM, bảng giá, chi phí, CMS, tài khoản và phân quyền.
- Quản lý trạng thái/giá booking, báo cáo cơ bản và CSV. Cảnh báo trùng phân công xe/tài xế cùng ngày.
- Mỗi dịch vụ chưa có giá sẽ hiển thị yêu cầu báo giá. Giá bảng giá riêng dùng để tham chiếu; nhân viên xác nhận giá booking.
- Dữ liệu demo danh mục lấy từ ảnh. Không có đánh giá giả, giá thực tế hay tài xế/xe giả.

## Triển khai
Chạy ứng dụng Node trên máy chủ có volume bền vững cho DATA_DIR (mặc định data/). Đặt PORT theo hosting, SECURE_COOKIE=true khi dùng HTTPS. Sao lưu SQLite định kỳ. Cấu hình reverse proxy HTTPS và giới hạn request. Không triển khai trên GitHub Pages vì cần backend.

## Phạm vi cần hoàn thiện trước vận hành chính thức
Xác nhận bảng giá, chính sách hủy, điều kiện vé tham quan/khách sạn, hình ảnh xe thực tế và sức chứa. Cấu hình tên miền, email thông báo, thông tin pháp lý và bảo mật dữ liệu khách. Chưa có thanh toán trực tuyến, tài xế đăng nhập riêng hay tích hợp hệ thống email; website gửi yêu cầu để nhân viên xác nhận.
