# Nguồn hình trang trí

Mọi hình nằm ở `packages/core/src/occasions/*/*.svg` và do `scripts/draw-art.mjs` sinh ra. Chạy `pnpm art` để vẽ lại.

- **Ai làm:** Claude (công cụ AI) viết mã vẽ, ngày 27/12/2026. Không chép, không dò theo hình có sẵn.
- **Chưa rõ:** quyền phát hành và quyền dùng thương mại với hình có AI tham gia. Đây là câu 4 trong `docs/release/expert-questions.md`; cần có câu trả lời trước khi phát hành 1.0 (RISK-002).

| Dịp | Chuyển động | Viền |
|---|---|---|
| Tết | Cánh mai, cánh đào, hoa mai | Cành mai, cành đào, cánh hoa rụng |
| Trung thu | Sao, đốm sáng | Đèn ông sao, lồng đèn, mây |
| Noel | Bông tuyết, hạt tuyết | Dây thông có đèn, đồi tuyết |
| Xuân | Cánh và hoa anh đào | Cành anh đào hai góc, đồng cỏ có tulip, cúc, oải hương, bướm |
| Hạ | Đốm nắng, hoa sứ | Mặt trời, lá cọ và trầu bà, hoa dâm bụt, bãi biển, thuyền buồm |
| Thu | Lá phong ba màu | Dây lá phong, thảm lá |
| Đông | Tinh thể tuyết, hạt tuyết | Cành linh sam phủ tuyết có quả thông và băng rủ, cây thông, đồi tuyết, nhà gỗ, người tuyết |

Chi tiết nở được khi khách cuộn trang (`bloom`) nằm giữa hai dấu `<!--o-->` và `<!--/o-->`; hàm `opens` trong script đặt các dấu này.

Dung lượng đã nén mỗi dịp do `pnpm check:package` đo, giới hạn 100 kB.
