# Quản Lý Áo Dài & Túi Chánh Tâm

![Build Status](https://img.shields.io/github/actions/workflow/status/USERNAME/ao-dai-chanh-tam/deploy.yml?branch=main&label=Build)
![Deploy Preview](https://img.shields.io/github/deployments/USERNAME/ao-dai-chanh-tam/github-pages?label=Deploy%20Preview)
![License](https://img.shields.io/badge/License-MIT-blue.svg)
![Node Version](https://img.shields.io/badge/Node-%3E%3D20-green.svg)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css)

Web app quản lý đơn hàng xưởng may Áo Dài & Túi Chánh Tâm: danh sách đơn, tiến độ từng màu áo, lịch sử thu tiền, bảng giá — đồng bộ 2 chiều với Google Sheets.

## Tính năng

- **Tổng quan**: KPI đơn/túi, tỉ lệ giới tính, tiến độ trạng thái, doanh thu theo năm (lọc theo năm), thống kê màu theo năm/tháng, xu hướng so với tháng trước
- **Danh sách đơn**: tìm kiếm, lọc năm/trạng thái/thanh toán/nhóm/màu, sắp xếp theo cột, phân trang; mobile xem dạng card, desktop dạng bảng
- **Chi tiết đơn**: thêm/bớt màu áo (tổng tiền tự cập nhật), tiến độ 3 trạng thái mỗi màu (nhận thợ / giao khách / gửi tiền thợ) kèm ngày, nộp tiền nhiều đợt, sửa tên khách, hủy/phục hồi đơn
- **Bảng giá**: quản lý giá theo giới tính/năm/khoảng ngày, bật tắt hiển thị, tự động chọn giá khi thêm đơn
- **Đồng bộ Google Sheets**: tải dữ liệu 3 sheet (AO-DAI, TUI, GIA-AO-DAI) qua JSONP; ghi đơn/bảng giá lên Apps Script; đơn chưa gửi được xếp hàng chờ và thử lại

## Chạy local

Không cần build để chạy — CSS đã build sẵn trong `css/tailwind.css`. Chỉ cần server tĩnh bất kỳ:

```bash
# Ví dụ với Node
npx serve .
# hoặc python
python -m http.server 8080
```

Mở `http://localhost:8080`.

## Build CSS (khi thêm class Tailwind mới)

Dự án build Tailwind offline (không CDN). `tailwind.config.js` quét `index.html` + `js/**/*.js`:

```bash
npm install
npm run build:css    # build 1 lần (--minify)
npm run watch:css    # build lại khi đổi file
```

Lưu ý: class mới phải nằm trong `index.html` hoặc `js/` (hoặc thêm vào `safelist`) rồi build lại, nếu không sẽ không có trong CSS.

## Chạy test

```bash
node tests/verify-gia-ao-dai.js            # parse sheet bảng giá + payload sync
node tests/verify-order-detail-colors.js   # logic thêm/bớt màu trong chi tiết đơn
node tests/verify-detail-compact-css.js    # mọi class trong order-detail.js có trong CSS build
node tests/verify-footer-buttons-spec.js   # spec footer modal chi tiết
node tests/verify-name-edit-css.js         # class sửa tên khách
node tests/verify-deploy-css.js            # rào chặn lỗi đã fix trước deploy
```

## Đồng bộ Google Sheets

Cấu hình trong `js/config.js`:

- `GOOGLE_SHEET_ID` — ID của Google Sheet dữ liệu (3 tab: `AO-DAI`, `TUI`, `GIA-AO-DAI`). Sheet phải **cho phép xem công khai** để đọc qua gviz/JSONP.
- `APPS_SCRIPT_URL` — URL web app của Apps Script nhận ghi dữ liệu (action `ADD`/`UPDATE`, body JSON).

## Deploy lên GitHub Pages

1. Push nhánh `main` lên GitHub.
2. Vào **Settings → Pages → Build and deployment**, chọn **Source: GitHub Actions** (KHÔNG chọn "Deploy from a branch").
3. Workflow `.github/workflows/deploy.yml` tự chạy khi push: build CSS → format check → chạy test → deploy.
4. Truy cập `https://lythanhtung-github.github.io/ao-dai-chanh-tam/`.

Lưu ý Service Worker: bản deploy có tên cache `chanhtam-<run_number>` (CI tự đánh số), nên mỗi lần deploy user luôn nhận được bản mới sau 1 lần reload. Khi dev local cache tên là `chanhtam-dev`.

Toàn bộ font/FontAwesome chạy local trong `assets/` — không phụ thuộc CDN, dùng được offline sau lần tải đầu.
