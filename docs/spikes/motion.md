# Thử độ mượt của hiệu ứng Trung thu

WBS-1.2, FR-007, FR-011, NFR-003. Trạng thái: **chờ đo trên điện thoại Android yếu (task 3.2)**.

## Cách đo
1. Trên máy tính, ở thư mục gốc của repo:

   ```bash
   pnpm --filter @seasonal-site-effects/spike-motion phone
   ```

2. Mở trang trên điện thoại bằng một trong hai cách:
   - **Cáp USB** (không phải mở cổng mạng): bật gỡ lỗi USB, chạy `adb reverse tcp:4310 tcp:4310`, rồi mở `http://localhost:4310` trên điện thoại.
   - **Cùng Wi-Fi**: mở địa chỉ "Network" mà lệnh trên in ra. Nếu không vào được, tường lửa đang chặn cổng 4310; dùng cách cáp USB.
3. Tắt tiết kiệm pin, đóng ứng dụng khác, sạc trên 30%.
4. Ghi tên máy và RAM, bấm **Đo**, không chạm màn hình khoảng 95 giây.
5. Tải file kết quả hoặc chép nội dung trong ô, đặt vào `docs/spikes/motion-results/`.

Xem hiệu ứng mà không có khung đo: thêm `/?demo` vào địa chỉ. Đổi số sao: `/?count=80`.

## Đọc kết quả
| Lượt | Ý nghĩa |
|---|---|
| `noEffect` | Máy khi không có hiệu ứng. Dưới 30 thì máy đã chậm sẵn, cần máy khác |
| `effect` | Có hiệu ứng, số sao cố định |
| `adaptiveEffect` | Có hiệu ứng, tự giảm sao khi dưới 30. **Đây là số để kết luận: đạt khi từ 30** |

`slowFrameShare` là tỷ lệ khung hình chậm hơn 33 ms.

## Đo trước trên máy tính (không dùng để kết luận)
Chrome giả lập Galaxy S9+, mỗi lượt 4 giây, ngày 27/12/2026. Đơn vị: khung hình/giây.

| CPU chậm đi | Số sao | Không hiệu ứng | Có hiệu ứng | Tự giảm sao |
|---|---|---|---|---|
| 1 lần | 24 | 60 | 60 | 60 |
| 6 lần | 24 | 60 | 60 | 60 |
| 20 lần | 24 | 59,5 | 55,5 | 55,0 |
| 20 lần | 600 (cố ý quá tải) | 59,5 | 8,3 | 12,8, còn 205 sao |

Giả lập chỉ làm chậm CPU, không giống GPU và bộ nhớ của điện thoại yếu.

## Kết quả trên máy thật
| Máy, RAM | Trình duyệt | Không hiệu ứng | Có hiệu ứng | Tự giảm sao | Kết luận |
|---|---|---|---|---|---|
| | | | | | |
