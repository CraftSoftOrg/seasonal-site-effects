# Điều khoản dịch vụ và điều kiện phát hành

WBS-1.5, NFR-008, NFR-020. Xem ngày 27/12/2026. Tóm tắt để ra quyết định, không thay cho bản gốc.

## Kết luận
Cả bốn dịch vụ dùng được với mức 0 đồng cho quy mô dự kiến. Điều kiện: **repo phải công khai trước khi phát hành 1.0**.

| Dịch vụ | Điều liên quan tới dự án | Dùng được? | Nguồn |
|---|---|---|---|
| npm | Cho dùng với dự án thương mại, kể cả giới thiệu bản trả phí; không cho hiện quảng cáo khi cài hoặc khi chạy | Có | [Điều khoản](https://docs.npmjs.com/policies/open-source-terms) |
| jsDelivr | Miễn phí, không giới hạn băng thông; package tối đa 150 MB | Có | [README chính thức](https://github.com/jsdelivr/jsdelivr#readme) |
| Cloudflare Pages | Gói miễn phí: 500 lần build mỗi tháng, 20.000 file, mỗi file tối đa 25 MiB; file tĩnh không giới hạn lượt tải | Có | [Giới hạn](https://developers.cloudflare.com/pages/platform/limits/), [giá](https://developers.cloudflare.com/pages/functions/pricing/) |
| GitHub Actions | Miễn phí cho repo công khai. Repo riêng tư có hạn mức; hết hạn mức mà chưa có thẻ thì bị dừng, không bị tính tiền | Có | [Cách tính](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |

Chưa kiểm tra được:
- Trang điều khoản sử dụng của jsDelivr (nội dung không tải được bằng công cụ); mới đọc README.
- Số phút Actions mỗi tháng của tổ chức; xem ở phần Billing của tổ chức.
- Bản điều khoản chung đầy đủ của Cloudflare.

## Điều kiện để phát hành có provenance (NFR-008)
Theo [npm trusted publishing](https://docs.npmjs.com/trusted-publishers):
- [ ] Repo công khai. npm **không** tạo provenance cho repo riêng tư, kể cả khi package công khai.
- [ ] Phát hành từ GitHub Actions trên máy của GitHub, có quyền `id-token: write`.
- [ ] Khai báo repo và workflow trong phần trusted publisher của package trên npm.
- [ ] `repository` trong `package.json` khớp địa chỉ repo, cả chữ hoa và thường.
- [ ] Tài khoản npm bật xác thực hai lớp.
