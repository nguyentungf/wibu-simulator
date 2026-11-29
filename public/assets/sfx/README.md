# Tài Nguyên Hiệu Ứng Âm Thanh (SFX) — `public/assets/sfx/`

Thư mục này chứa hiệu ứng âm thanh `.mp3` tách riêng cho từng nhẫn thuật. Nếu file nào chưa có, hệ thống tự động dùng âm thanh tổng hợp Web Audio tương ứng trong `ProceduralFallbackAudio.ts`.

## Danh sách file hiện tại & Phân loại phát

### 1. Nhóm `one-shot` (Phát 1 lần khi kích hoạt chiêu)
| Tên file đang cấu hình | Fallback tên chuẩn | Nhẫn thuật | Âm lượng mặc định |
| :--- | :--- | :--- | :---: |
| `teleport.mp3` | — | Dịch Chuyển Tức Thời (Shunshin) | `0.85` |
| `naruto_shadow_clones.mp3` | `shadow_clone.mp3` | Ảnh Phân Thân (Tiếng nổ khói *Puff!*) | `0.90` |
| `sharingann.mp3` | `sharingan.mp3` | Kích hoạt Mangekyou Sharingan | `0.85` |

### 2. Nhóm `intro-loop` (Phát file `.mp3` khởi động 1 lần, sau đó tự chuyển sang vòng lặp Web Audio API)
| Tên file đang cấu hình | Fallback tên chuẩn | Nhẫn thuật | Âm lượng mặc định |
| :--- | :--- | :--- | :---: |
| `naruto-rasenganshippuden-mp3cut.mp3` | `rasengan.mp3` | Rasengan — La Toàn Hoàn | `0.75` |
| `rasen-shuriken-sound-effect.mp3` | `rasenshuriken.mp3` | Phong Độn: Rasenshuriken | `0.85` |
| `katon-gaukakyu-no.mp3` | `fireball.mp3` | Hỏa Độn: Hào Hỏa Cầu | `0.85` |
| `chidori_sound.mp3` | `chidori.mp3` | Lôi Độn: Chidori (Ngàn chim hót) | `0.80` |
| `kamui.mp3` | — | Kamui — Xoáy không gian | `0.75` |

> **Lưu ý Vite:** Luôn đặt file mới vào `public/assets/sfx/` (không chép trực tiếp vào `dist/assets/sfx/` vì `npm run build` sẽ ghi đè thư mục `dist/`).
