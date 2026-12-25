# Anime Rig Studio

Ứng dụng dựng hoạt ảnh Anime 2D chạy tĩnh trên trình duyệt, phù hợp GitHub Pages.

## Chạy thử
Mở `index.html` bằng trình duyệt hiện đại hoặc dùng Live Server.

## Đưa lên GitHub Pages
1. Tạo repository `anime-rig-studio`.
2. Tải toàn bộ nội dung thư mục này lên nhánh `main`.
3. Vào **Settings → Pages**.
4. Chọn **Deploy from a branch**, branch `main`, folder `/ (root)`.
5. Mở URL GitHub Pages được cung cấp.

## Hiện có
- Import PNG, WebP, JPEG từ thiết bị.
- Canvas 16:9, 9:16 và 1:1.
- Chọn, di chuyển, xoay, scale, flip layer.
- Pivot kéo trực tiếp trên sân khấu.
- Timeline và keyframe transform cơ bản.
- Nội suy Linear, Ease In/Out, Step/Hold.
- Onion preview đơn giản, grid, safe zone.
- Lưu/mở dự án JSON và xuất PNG.

## Giới hạn bản đầu
Đây là prototype nền tảng. Chưa có waveform/audio, render WebM, undo/redo, lưu tự động IndexedDB, rig slot liên kết sprite và onion skin theo frame trước/sau. Dữ liệu ảnh được nhúng trong JSON nên file dự án có thể lớn.
