# Tài Nguyên Nhạc Nền (BGM) — `public/assets/bgm/`

Thư mục này chứa nhạc nền `.mp3` được phát liên tục theo vòng lặp và chuyển đổi mượt (**crossfade**) khi kích hoạt nhẫn thuật. Nếu chưa có file, `SoundManager.ts` sẽ tự động chuyển sang nhạc nền tổng hợp Web Audio (`ProceduralFallbackAudio.ts`).

## Quy cách đặt tên file

| Tên file chuẩn | Vai trò | Loop | Âm lượng mặc định |
| :--- | :--- | :---: | :---: |
| `theme_idle.mp3` | Nhạc nền trạng thái chờ / kết ấn bình thường | Có (`true`) | `0.45` |
| `theme_battle.mp3` | Nhạc nền cao trào khi đang thi triển nhẫn thuật | Có (`true`) | `0.55` |

## Khuyến nghị kỹ thuật
- Định dạng: `.mp3` (44.1 kHz, Stereo, 128–192 kbps).
- Nên cắt điểm đầu & cuối sạch (hoặc fade nhẹ ở đầu/cuối) để vòng lặp mượt mà và chuẩn hóa âm lượng quanh `-14 LUFS`.
