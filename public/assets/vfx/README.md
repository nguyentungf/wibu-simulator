# Tài Nguyên Video Hiệu Ứng (VFX) — `public/assets/vfx/`

Thư mục này chứa các video hiệu ứng nhẫn thuật (`.mp4` hoặc `.webm`). Khi khởi động, hệ thống sẽ tự động kiểm tra và ưu tiên nạp file trong thư mục này; nếu chưa có file, ứng dụng tự động dùng đồ họa Canvas fallback (`ProceduralFallbackVFX.ts`).

## Quy cách đặt tên file & Cấu hình mặc định

| Tên file chuẩn (`.mp4` hoặc `.webm`) | Nhẫn thuật | Kiểu nền khuyến nghị | Ngưỡng mặc định | Độ phân giải khuyến nghị |
| :--- | :--- | :--- | :---: | :--- |
| `rasengan.mp4` | Rasengan (La Toàn Hoàn) | **Black Screen (`luma`)** | `28` | `512x512` (1:1), 30/60fps |
| `rasenshuriken.mp4` | Phong Độn: Rasenshuriken | **Black Screen (`luma`)** | `30` | `512x512` (1:1), 30/60fps |
| `chidori.mp4` | Lôi Độn: Chidori | **Black Screen (`luma`)** | `26` | `512x512` (1:1), 30/60fps |
| `fireball.mp4` | Hỏa Độn: Hào Hỏa Cầu | **Black Screen (`luma`)** | `28` | `640x360` hoặc `512x512`, 30fps |
| `sharingan.mp4` | Mangekyou Sharingan (Itachi) | **Green Screen (`chroma`)** | `55` | `256x256` hoặc `512x512` (1:1) |
| `kamui.mp4` | Mangekyou Kamui (Obito) | **Green Screen (`chroma`)** | `55` | `256x256` hoặc `512x512` (1:1) |
| `smoke.mp4` | Khói Ảnh Phân Thân | **Black Screen (`luma`)** | `32` | `512x512` (1:1), 30fps |

## Lưu ý tối ưu 60 FPS
- Nên nén video bằng **H.264 (`.mp4`)** hoặc **VP9 (`.webm`)** và **gỡ bỏ track âm thanh (`-an`)** để trình duyệt giải mã phần cứng mượt mà nhất.
- Với video nền xanh lá (**Green Screen**), hãy dùng màu xanh `#00FF00` đồng nhất để thuật toán Spill Suppression khử viền xanh sạch nhất.
- Có thể tinh chỉnh trực tiếp `keyMode`, `threshold` và `zoom` ngay trong UI **Tài Nguyên Studio** khi ứng dụng đang chạy.
