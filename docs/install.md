# Cài trang trí vào website

> Bản 0.1. [English](install.en.md). Chỉnh cấu hình ở [trang setting](https://craftsoftorg.github.io/seasonal-site-effects/), đủ tiếng Việt và tiếng Anh.

## Cài trong 3 bước

### Cách 1: website HTML, WordPress, PHP

1. Tải file `craftsoft-seasonal-site-effects-0.1.1.tgz` ở [trang phát hành](https://github.com/CraftSoftOrg/seasonal-site-effects/releases), giải nén, rồi chép **toàn bộ nội dung** thư mục `package/dist` vào website, ví dụ thư mục `/decor/`. Giữ nguyên thư mục con `art`.
2. Tạo file `decor.config.json` ở thư mục gốc của website. Lấy nội dung bằng nút **Chép cấu hình** ở trang setting.
3. Thêm một dòng vào `<head>`:

```html
<script type="module" src="/decor/auto.js"></script>
```

Mở `https://website-cua-ban/?decor-preview=tet` để xem ngay mà không cần chờ đến Tết. Giá trị khác: `midAutumn`, `christmas`, `spring`, `summer`, `autumn`, `winter`.

Bốn mùa tắt sẵn. Muốn hiện thì bật ở trang setting; gặp ngày lễ thì mùa nhường cho lễ.

**Banner.** Ở trang setting, mở phần Banner rồi viết tối đa 120 ký tự. Banner "Mọi lúc" hiện quanh năm hoặc trong khoảng ngày bạn đặt, kể cả khi không có trang trí. Mỗi dịp có thể có banner riêng, ví dụ "Shop nghỉ Tết từ 28 đến mùng 6"; khi website hiện dịp đó, banner riêng thay banner "Mọi lúc". Banner đếm ngược được và tự ẩn sau ngày cuối. Khách đóng thì không hiện lại cho đến khi đóng tab. Khung chỉnh được màu, vị trí (sáu chỗ), cỡ chữ và độ đậm của nền; chữ tự đổi trắng hoặc đen theo màu khung. Chữ này ai xem website cũng đọc được, nên đừng ghi mã giảm giá riêng cho một người.

**Viền nở dần.** Bật mục "Viền nở dần khi cuộn trang": viền thưa ở đầu trang và nở đủ khi khách đọc đến cuối. Tắt sẵn.

Không muốn tự đặt file thì lấy thẳng từ jsDelivr (dùng được khi package đã có trên npm), luôn ghi đủ số phiên bản:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@craftsoft/seasonal-site-effects@0.1.1/dist/auto.js"></script>
```

### Cách 2: dự án dùng npm (React, Vue, Next.js…)

```bash
npm install @craftsoft/seasonal-site-effects
```

(Dùng được khi package đã có trên npm.) Đặt `decor.config.json` trong thư mục `public`, rồi gọi một lần ở phía trình duyệt:

```js
import { start } from '@craftsoft/seasonal-site-effects';

start();
```

Gọi khi dựng trang ở máy chủ thì hàm không làm gì, nên không gây lỗi.

## Tuỳ chọn khi cài

| Việc | Thẻ script | npm |
|---|---|---|
| Đổi chỗ đặt file cấu hình | `data-config="/files/decor.json"` | `start({ configUrl: '/files/decor.json' })` |
| Đổi thứ tự lớp (mặc định 1000) | `data-z-index="50"` | `start({ zIndex: 50 })` |

File cấu hình phải nằm **cùng tên miền** với website.

## Đổi cấu hình về sau

Chỉ thay nội dung `decor.config.json` rồi tải lại trang. Website ở Vercel hoặc Netlify phải deploy lại.

## Lỗi thường gặp

Mọi thông báo ở console của trình duyệt bắt đầu bằng `[seasonal-site-effects]`.

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| Không thấy gì, console không báo lỗi | Hôm nay không nằm trong dịp nào đang bật (bốn mùa tắt sẵn). Thử thêm `?decor-preview=tet` vào địa chỉ. |
| Vẫn không thấy gì khi xem thử | Mở mục Network xem `auto.js` có tải được không. Trang mở bằng `file://` không chạy được, cần máy chủ web. |
| `could not read /decor.config.json` | Sai chỗ đặt file, hoặc nội dung chép thiếu. Trang trí vẫn chạy bằng giá trị mặc định. |
| `problems in /decor.config.json` | Có mục sai. Console ghi rõ tên từng mục và giá trị được dùng thay. |
| Có viền nhưng không có gì bay | Thiết bị đang bật giảm chuyển động. Đây là hành vi đúng. |
| Khách không thấy trang trí | Khách đã bấm nút tắt, hoặc `showOnMobile` đang tắt trên điện thoại. |
| Sửa file mà website không đổi | Xoá bộ nhớ đệm của plugin hoặc CDN. Package luôn hỏi máy chủ bản mới. |
| `no date for "tet" in …` | Bảng ngày âm lịch của bản đang cài đã hết. Nâng cấp package. |
| Viền trên che logo hoặc menu | Viền trên cao khoảng 100–135 px trên máy tính, 45–60 px trên điện thoại, và mặc định đang bật. Bỏ mép trên, chọn mép khác, giảm độ rõ, hoặc đặt menu cao hơn bằng `data-z-index`. |
| Trang trí đè lên menu hoặc hộp thoại | Đặt `data-z-index` thấp hơn `z-index` của menu. Hộp thoại mở bằng `showModal()` luôn nằm trên. |

## Website có chính sách bảo mật nội dung (CSP)

Cần cho phép:

```
script-src 'self'; connect-src 'self'; img-src 'self' data:
```

Nếu dùng jsDelivr thì thêm `https://cdn.jsdelivr.net` vào `script-src`. `data:` cần cho hình vì hình nằm sẵn trong file mã. Không cần `unsafe-inline` hay `unsafe-eval`.

## Package làm gì và không làm gì

- Chỉ tải file của chính nó và `decor.config.json`, đều từ website của bạn. Không gửi dữ liệu đi đâu.
- Lưu trong trình duyệt của khách: khách đã tắt trang trí hay chưa, và thông báo khách vừa đóng (mất khi đóng tab).
- Trang trí không nhận chuột; chỉ nút tắt và khung thông báo là bấm được. Không đổi nội dung trang. Gặp lỗi thì tự dừng, website vẫn chạy.
