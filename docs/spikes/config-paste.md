# Thử dán cấu hình trên các loại host

WBS-1.3, FR-003, FR-035. Trạng thái: **chờ thử trên host thật (task 4.2)**.

Bộ thử là ba file trong `spikes/config-paste`: `index.html`, `probe.js`, `decor.config.json`. Trang hiện số `opacity` đang đọc được và thông tin bộ nhớ đệm của máy chủ.

## Các bước chung
1. Đưa cả ba file lên cùng một thư mục, mở trang, thấy số **60**.
2. Đổi `60` thành `25` trong `decor.config.json` trên host, lưu lại.
3. Tải lại trang bình thường, **không** xoá bộ nhớ đệm.
4. Ghi: số có đổi thành 25 không, mất bao lâu, và các dòng `cache-control`, `age` trên trang.
5. Thử lại bằng điện thoại. Xong thì xoá thư mục thử.

## Riêng từng nơi
- **Host thường**: dùng trình quản lý file (cPanel, DirectAdmin) hoặc FTP; đặt ở `public_html/decor-probe/`.
- **WordPress**: đặt ở `wp-content/uploads/decor-probe/` bằng trình quản lý file của host. Thử thêm: tải `decor.config.json` lên qua **Media** và ghi thông báo nhận được. Nếu có plugin bộ nhớ đệm hoặc CDN thì ghi tên.
- **Vercel**: đưa thư mục lên như một dự án tĩnh. Đổi file trong mã nguồn, deploy, đo thời gian từ lúc đổi đến lúc trang hiện 25.

## Điều đã biết trước
**WordPress mặc định không nhận file JSON qua thư viện Media.** Danh sách loại file trong [mã nguồn WordPress](https://github.com/WordPress/wordpress-develop/blob/trunk/src/wp-includes/functions.php) (hàm `wp_get_mime_types`, xem ngày 27/12/2026) không có `json`. Chủ web phải dùng trình quản lý file của host, hoặc cần cách khác. Việc này làm lời hứa "chỉ cần dán" khó hơn trên WordPress (RISK-008).

## Kết quả
Kết luận chọn một: đổi ngay / phải chờ deploy / không làm được.

| Nơi | Cách đặt file | Kết luận | Thời gian | `cache-control` | Ghi chú |
|---|---|---|---|---|---|
| Máy cá nhân (giả lập host cho lưu đệm 1 giờ) | Thay file | Đổi ngay | Tải lại trang | `max-age=3600` | Test tự động trên Chromium, Firefox, WebKit |
| Host thường | | | | | |
| WordPress, trình quản lý file | | | | | |
| WordPress, thư viện Media | | | | | |
| Vercel | | | | | |
