# Shinobi Vision — Naruto AR Jutsu Simulator

Ứng dụng web thực tế tăng cường (AR) chạy trực tiếp trên trình duyệt, sử dụng **MediaPipe Tasks Vision** (Hand Landmarker, Face Landmarker & Selfie Segmenter), **HTML5 Canvas 2D** và **Web Audio API** để nhận diện cử chỉ tay và biểu cảm khuôn mặt theo thời gian thực, kích hoạt các nhẫn thuật Naruto cùng hiệu ứng hình ảnh và âm thanh sống động.

---

## Tính năng nổi bật

- **Theo dõi thời gian thực trên trình duyệt**: Kết hợp đồng thời Hand Landmarker (2 bàn tay), Face Landmarker (478 điểm mốc + blendshapes mắt/miệng) và Selfie Image Segmenter với khả năng tăng tốc GPU/WebGL.
- **Đồ họa & tách nền đa lớp (Procedural VFX + Video Keying)**:
  - Tự động vẽ hiệu ứng bằng Canvas 2D (Rasengan 3D theo góc nghiêng lòng bàn tay, ngọn lửa Hỏa Độn chân thực, tia sét Chidori, khung xương Susanoo trước/sau cơ thể, xoáy không gian Kamui, Dolly Zoom & rung chấn Thần La Thiên Chinh...).
  - Hỗ trợ nạp video hiệu ứng riêng (`.mp4` / `.webm`) với bộ tách nền Luma (Black Screen) và Chroma (Green Screen + Spill Suppression).
- **Âm thanh lai (Hybrid MP3 + Web Audio API)**:
  - Các chiêu thức duy trì phát file `.mp3` khởi động một lần rồi chuyển mượt sang vòng lặp tổng hợp bằng Web Audio API; có sẵn hệ thống âm thanh tổng hợp dự phòng (`ProceduralFallbackAudio`) nếu thiếu file `.mp3`.
  - Hỗ trợ crossfade nhạc nền (`idle` / `battle`) và điều chỉnh âm lượng BGM / SFX độc lập.
- **Tài Nguyên Studio trực tiếp**: Tùy chỉnh ngưỡng tách nền, độ phóng đại và thử nghiệm thay thế VFX/BGM/SFX ngay trong giao diện web.

---

## Danh sách Nhẫn Thuật & Cách thi triển

| STT | Nhẫn thuật | Ký hiệu | Cách kích hoạt |
| :---: | :--- | :--- | :--- |
| 1 | **Dịch Chuyển Tức Thời** | `瞬間移動` | Duỗi & chụm ngón trỏ + ngón giữa (gập các ngón còn lại), đưa chạm gần vùng trán. Nên bấm **Chụp Nền** trước khi đứng vào khung hình để tàng hình sạch nhất. |
| 2 | **Rasengan — La Toàn Hoàn** | `螺旋丸` | Xòe rộng cả 5 ngón **bàn tay phải**, hướng lòng bàn tay về camera. Đưa tay gần/xa để thay đổi kích thước cầu chakra theo phối cảnh. |
| 3 | **Phong Độn: Rasenshuriken** | `風遁・螺旋手裏剣` | Khi đang tụ Rasengan bằng tay phải, **giơ tay cao quá đầu** hoặc **đưa tay trái lại gần tay phải** để nén thành phi tiêu gió 4 cánh. |
| 4 | **Ảnh Phân Thân Chi Thuật** | `影分身の術` | Cả hai tay duỗi & chụm ngón trỏ + giữa, bắt chéo vuông góc thành dấu cộng (`+`) trước ngực/mặt (hỗ trợ 2 hoặc 4 phân thân; nhấn nút hủy hoặc giải ấn để thu hồi). |
| 5 | **Mangekyou Sharingan (Itachi)** | `万華鏡写輪眼` | Nhắm chặt cả hai mắt liên tục **≥ 1.0 giây** rồi mở mắt ra để kích hoạt. Nhắm mắt lại sẽ tắt. |
| 6 | **Hỏa Độn: Hào Hỏa Cầu** | `火遁・豪火球の術` | Đưa một bàn tay khum hình chữ **C** đặt sát miệng/cằm đồng thời **mở miệng rộng** để phun cầu lửa theo hướng quay mặt. |
| 7 | **Lôi Độn: Chidori** | `雷遁・千鳥` | Dùng **tay trái nắm lấy cổ tay phải**, bàn tay phải khum nhẹ như móng vuốt hướng về phía trước. |
| 8 | **Kamui — Thần Uy (Obito)** | `神威・万華鏡写輪眼` | Che một bên mắt hoặc **nhắm mắt trái & mở to mắt phải** để kích hoạt xoáy không gian. Giữ liên tục **≥ 3.0 giây** để hút toàn bộ cơ thể biến mất vào không gian Kamui. |
| 9 | **Susanoo — Tu Tá Năng Hồ (Sasuke)** | `須佐能乎` | Giơ một bàn tay bất kỳ tạo dấu **OK (👌)** (chụm ngón cái + ngón trỏ thành vòng tròn, duỗi 3 ngón còn lại) để triệu hồi khung xương sườn & giáp chakra tím bao quanh người. |
| 10 | **Rinnegan — Luân Hồi Nhãn** | `輪廻眼` | Nháy cả hai mắt **2 lần liên tiếp cách nhau dưới 2.0 giây** để bật/tắt Rinnegan. |
| 11 | **Thần La Thiên Chinh (Shinra Tensei)** | `神羅天征` | Khi **đang bật Rinnegan**, **đập 2 lòng bàn tay vào nhau** để phóng sóng xung kích trọng lực kèm hiệu ứng **Dolly Zoom** và rung chấn toàn khung hình. |

---

## Công nghệ sử dụng

- **Ngôn ngữ & Bundler**: TypeScript (`^5.7.3`), Vite (`^6.2.0`)
- **Giao diện**: HTML5, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Thị giác máy tính**: `@mediapipe/tasks-vision` (`0.10.14`)
- **Đồ họa & Âm thanh**: HTML5 Canvas 2D API, Web Audio API

---

## Cấu trúc thư mục

```text
shinobi-vision/
├── index.html                        # Giao diện chính, màn hình chờ, HUD & bảng hướng dẫn
├── package.json                      # Khai báo dependencies và npm scripts
├── tsconfig.json                     # Cấu hình TypeScript (strict mode)
├── vite.config.ts                    # Cấu hình Vite + Tailwind CSS v4 (port 5173)
├── public/assets/
│   ├── bgm/                          # Nhạc nền idle / battle (xem public/assets/bgm/README.md)
│   ├── sfx/                          # Âm thanh hiệu ứng nhẫn thuật (xem public/assets/sfx/README.md)
│   └── vfx/                          # Video hiệu ứng nền đen/xanh (xem public/assets/vfx/README.md)
└── src/
    ├── main.ts                       # Điểm khởi chạy ứng dụng
    ├── App.ts                        # Vòng lặp chính, điều phối nhận diện, audio & render pipeline
    ├── style.css                     # Hiệu ứng glow HUD và style tùy chỉnh
    ├── config/
    │   ├── assetManifest.ts          # Danh mục tài nguyên VFX, BGM, SFX và cơ chế probe URL
    │   └── jutsuConfig.ts            # Metadata HUD và toàn bộ hằng số/ngưỡng nhẫn thuật (SSOT)
    ├── core/
    │   ├── CameraManager.ts          # Quản lý webcam, canvas toàn màn hình & chuyển đổi tọa độ
    │   ├── GestureRecognizer.ts      # Máy trạng thái nhận diện cử chỉ tay & biểu cảm mắt/miệng
    │   └── VisionTracker.ts          # Khởi tạo & suy luận MediaPipe Hand/Face/Segmenter
    ├── graphics/
    │   ├── KamuiDistortion.ts        # Thuật toán xoáy biến dạng không gian Kamui
    │   ├── PersonSegmenter.ts        # Tách người khỏi nền & lưu phông nền sạch
    │   ├── ProceduralFallbackVFX.ts  # Bộ dựng đồ họa Canvas 2D cho toàn bộ 11 nhẫn thuật
    │   └── VideoKeyedAsset.ts        # Tách nền Luma/Chroma thời gian thực cho video VFX
    ├── audio/
    │   ├── SoundManager.ts           # Quản lý phát MP3 one-shot, intro-loop & crossfade BGM
    │   └── ProceduralFallbackAudio.ts# Tổng hợp âm thanh nhẫn thuật & BGM bằng Web Audio API
    └── ui/
        ├── HudController.ts          # Cập nhật thanh trạng thái chiêu thức, eye-charge & các nút điều khiển
        └── AssetStudioModal.ts       # Hộp thoại Tài Nguyên Studio chỉnh sửa VFX/Audio trực tiếp
```

---

## Cài đặt & Chạy cục bộ

### Yêu cầu
- Node.js (khuyến nghị bản LTS `>= 18`)
- Trình duyệt hiện đại hỗ trợ Webcam, WebGL và Web Audio API (Chrome / Edge)
- Kết nối Internet ở lần tải đầu tiên để nạp mô hình MediaPipe WASM/Task từ CDN

### Các bước chạy

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy server phát triển (http://localhost:5173)
npm run dev
```

### Các lệnh khác

```bash
# Kiểm tra kiểu TypeScript
npm run typecheck

# Build bản production vào thư mục dist/
npm run build

# Xem thử bản build production
npm run preview
```

---

## Deploy trên Render (Blueprint)

Repository đã được cấu hình sẵn tệp [`render.yaml`](render.yaml) để triển khai dưới dạng **Static Site** trên [Render](https://render.com) qua HTTPS (bắt buộc để trình duyệt cấp quyền Webcam):

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/nguyentungf/wibu-simulator)

Hoặc cài đặt thủ công trong Render Dashboard:
1. Chọn **New +** → **Blueprint**.
2. Kết nối repository `nguyentungf/wibu-simulator` (nhánh `main`).
3. Render sẽ tự động đọc [`render.yaml`](render.yaml), chạy `npm ci && npm run build` và xuất bản thư mục `./dist`.

---

## Tùy biến tài nguyên (VFX / BGM / SFX)

Ứng dụng hoạt động ngay lập tức với đồ họa Canvas và âm thanh Web Audio tích hợp sẵn. Nếu muốn bổ sung hoặc thay thế bằng video/nhạc riêng, xem chi tiết quy cách đặt tên file tại:
- [Hướng dẫn VFX (`public/assets/vfx/README.md`)](public/assets/vfx/README.md)
- [Hướng dẫn SFX (`public/assets/sfx/README.md`)](public/assets/sfx/README.md)
- [Hướng dẫn BGM (`public/assets/bgm/README.md`)](public/assets/bgm/README.md)
