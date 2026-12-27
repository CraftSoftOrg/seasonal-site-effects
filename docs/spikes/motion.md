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
3. Đặt **thời gian tắt màn hình từ 5 phút trở lên** (màn hình tắt là lần đo bị huỷ). Tắt tiết kiệm pin, đóng ứng dụng khác, sạc trên 30%.
4. Ghi tên máy và RAM, bấm **Đo**, không chạm màn hình khoảng 95 giây.
5. Tải file kết quả hoặc chép nội dung trong ô, đặt vào `docs/spikes/motion-results/`. **Lưu trước khi đo tiếp**, vì lần đo sau ghi đè lần trước.
6. Nghỉ 5 phút cho máy nguội, đo lần hai rồi lưu. Hai lần khác nhau thì **kết luận theo lần thấp hơn**.

Xem hiệu ứng mà không có khung đo: thêm `/?demo` vào địa chỉ. Đổi số sao: `/?count=80`.

## Đọc kết quả
| Lượt | Ý nghĩa |
|---|---|
| `noEffect` | Máy khi không có hiệu ứng. Dưới 29,5 thì máy đã chậm sẵn, cần máy khác; từ 29,5 đến dưới 30 thì ghi lại, chủ dự án quyết định |
| `effect` | Có hiệu ứng, số sao cố định |
| `adaptiveEffect` | Có hiệu ứng, tự giảm sao khi dưới 30. **Đây là lượt để kết luận** |

Mỗi lượt có hai số:
- `averageFps`: trung bình cả lượt, gồm cả lúc đang giảm sao.
- `settledFps`: trung bình sau khi số sao thôi thay đổi. Là `null` khi phần đó ngắn hơn 5 giây; khi ấy dùng `averageFps`.

**Kết luận theo `settledFps` của `adaptiveEffect`:**
- Từ 30: đạt.
- Từ 29,5 đến dưới 30: màn hình có thể bị khoá ở 30 và chỉ rớt vài khung hình. Ghi lại, chủ dự án quyết định.
- Dưới 29,5: không đạt.

`slowFrameShare` là tỷ lệ khung hình chậm hơn 33 ms. Máy chạy đều đúng 30 khung hình/giây (33,3 ms mỗi khung) sẽ có số này gần 1, không có nghĩa là giật.

## Đo trước trên máy tính (không dùng để kết luận)
Chrome giả lập Galaxy S9+, ngày 27/12/2026. Đơn vị: khung hình/giây, trung bình cả lượt.

| CPU chậm đi | Số sao | Giây mỗi lượt | Không hiệu ứng | Có hiệu ứng | Tự giảm sao |
|---|---|---|---|---|---|
| 1 lần | 24 | 4 | 60 | 60 | 60 |
| 6 lần | 24 | 4 | 60 | 60 | 60 |
| 20 lần | 24 | 10 | 60 | 46,4 | 45,4 |
| 20 lần | 600 (cố ý quá tải) | 10 | 60 | 7,3 | 22,2, còn 70 sao, chưa ổn định |

Một lần đo trước đó ở mức 20 lần, 4 giây mỗi lượt, cho 55 thay vì 45: số giả lập dao động đáng kể giữa các lần.

Giả lập chỉ làm chậm CPU, không giống GPU và bộ nhớ của điện thoại yếu.

## Kết quả trên máy thật
Ghi `settledFps`; nếu là `null` thì ghi `averageFps` và chú thích.

| Máy, RAM | Trình duyệt | Lần đo | Không hiệu ứng | Có hiệu ứng | Tự giảm sao | Kết luận |
|---|---|---|---|---|---|---|
| | | 1 | | | | |
| | | 2 | | | | |
