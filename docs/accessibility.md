# Kết quả kiểm tra dễ đọc, nhấp nháy, bàn phím

WBS-5.2. Đo ngày 27/12/2026 trên máy tính cá nhân, trang mẫu `examples/html`, bằng `e2e/readability.spec.ts`. Chạy lại: `pnpm build && pnpm e2e e2e/readability.spec.ts`.

## Tương phản chữ (NFR-010, cần từ 4.5:1)

20 khung hình mỗi lần, mức mặc định. Số trong bảng là điểm thấp nhất có hạt đè lên chữ.

| Dịp | Màn hình | Chromium | Firefox | WebKit |
|---|---|---|---|---|
| Tết | Máy tính | 5.51 | 5.57 | 5.41 |
| Tết | Điện thoại | 5.41 | 5.41 | 5.41 |
| Trung thu | Máy tính | 8.54 | 8.74 | 6.39 |
| Trung thu | Điện thoại | 6.62 | 6.20 | 5.56 |
| Noel | Máy tính | 5.11 | 5.11 | 5.11 |
| Noel | Điện thoại | 5.11 | 5.42 | 5.14 |
| Xuân | Máy tính | 5.33 | 5.30 | 5.33 |
| Xuân | Điện thoại | 5.33 | 5.33 | 8.41 |
| Hạ | Máy tính | 5.42 | 5.51 | 5.36 |
| Hạ | Điện thoại | 5.38 | 5.55 | 5.95 |
| Thu | Máy tính | 5.60 | 5.60 | 5.60 |
| Thu | Điện thoại | 5.60 | 5.88 | 5.60 |
| Đông | Máy tính | 5.14 | 5.11 | 5.14 |
| Đông | Điện thoại | 8.06 | 6.02 | 5.14 |

Lần đo đầu chỉ đạt khoảng 2:1. Đã sửa: hạt trên vùng nội dung mờ hơn, hạt chồng nhau không cộng dồn độ đậm.

## Nhấp nháy (NFR-011, tối đa 3 lần mỗi giây)

Đo ở mức mạnh nhất: rõ 100%, nhiều, nhanh, lớn; trên nền trắng và nền đen, từng ô 64 px của trang (cả trên màn hình nét gấp đôi). Hạt bay ngẫu nhiên nên số có thể lệch 1; mùa Thu đo 60 lần, cao nhất là 3.

| Dịp | Chromium | Firefox | WebKit |
|---|---|---|---|
| Tết | 2 | 1 | 1 |
| Trung thu | 0 | 0 | 0 |
| Noel | 1 | 0 | 0 |
| Xuân | 1 | 0 | 1 |
| Hạ | 0 | 0 | 0 |
| Thu | 3 | 2 | 2 |
| Đông | 1 | 0 | 1 |

## Bàn phím (NFR-012)

- Nút tắt cho khách: tới được bằng Tab, bấm được bằng phím, từ 24×24 px. Đạt trên cả ba trình duyệt.
- Trang setting: mọi ô chỉnh tới được bằng Tab trên Chromium và Firefox. WebKit không kiểm tra tự động vì Safari mặc định bỏ qua nút khi bấm Tab.

## Chưa bao gồm

- Chữ nằm dưới **viền**: phép đo ở NFR-010 chỉ tính hạt bay. Trang mẫu chừa sẵn khoảng trống ở đầu trang; website có menu sát mép trên sẽ bị viền mặc định đè lên một phần.
- Điện thoại thật, trình đọc màn hình thật.
- Website có chữ vốn đã nhạt màu, hoặc cấu hình rõ hơn mặc định.
