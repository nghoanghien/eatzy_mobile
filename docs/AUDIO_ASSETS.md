# Đặc tả Tài nguyên Âm thanh Ứng dụng (Audio Assets Specification)

Tài liệu này quy định danh mục, định dạng, độ dài, âm lượng và mục đích sử dụng của các file âm báo âm thanh trong hệ sinh thái ứng dụng Eatzy Mobile (`apps/customer`, `apps/driver`, `apps/restaurant`).

---

## 1. Vị trí lưu trữ trong mã nguồn (Source Location)

Các file âm thanh chuẩn được lưu tại thư mục:
```text
packages/lib/assets/sounds/
├── new_order.wav       (hoặc new_order.mp3)
├── driver_offer.wav    (hoặc driver_offer.mp3)
├── message.wav         (hoặc message.mp3)
└── confirm.wav         (hoặc confirm.mp3)
```

> **Lưu ý triển khai**:
> - Hệ thống đã tạo sẵn các file placeholder chuẩn WAV PCM 44 bytes để Metro Bundler và `expo-audio` phân giải tĩnh (static `require()`) an toàn, không bao giờ bị crash app do thiếu file.
> - Khi đội ngũ âm thanh / UI/UX bàn giao bản thu âm chính thức, chỉ cần ghi đè (overwrite) các file tương ứng trong thư mục trên với cùng tên file.

---

## 2. Bảng Danh mục Âm thanh Chi tiết (Audio Registry Matrix)

| Tên định danh (`SoundName`) | Tên file vật lý | Định dạng chuẩn | Độ dài khuyến nghị | Vòng lặp (`loop`) | Độ lớn (dBFS / LUFS) | Ứng dụng sử dụng | Mô tả & Tình huống kích hoạt |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **`newOrder`** | `new_order.wav` / `.mp3` | WAV (16-bit PCM, 44.1kHz) hoặc MP3 (192kbps) | 1.5s - 2.5s | **Có (Loopable)** | -10 đến -12 LUFS (To, vang, rõ trong bếp) | **Restaurant** (KDS Tablet / Mobile) | Phát chuông lặp dồn dập khi có đơn hàng mới chuyển sang trạng thái chờ quán nhận (`pending`). Lặp liên tục cho đến khi đầu bếp bấm nhận đơn hoặc sau trần thời lượng tối đa 60s. |
| **`driverOffer`** | `driver_offer.wav` / `.mp3` | WAV (16-bit PCM, 44.1kHz) hoặc MP3 (192kbps) | 1.0s - 1.8s | **Có (Loopable)** | -12 đến -14 LUFS (Rõ ràng khi ngoài đường) | **Driver** | Phát chuông khi có cuốc xe/đơn giao mới phù hợp gửi tới tài xế. Chuông đi kèm với đồng hồ đếm ngược 15 giây, dừng ngay khi tài xế bấm "Nhận đơn", "Từ chối" hoặc hết hạn 15s. |
| **`message`** | `message.wav` / `.mp3` | WAV hoặc MP3 | 0.3s - 0.6s | **Không (Single shot)** | -16 đến -18 LUFS (Tinh tế, êm dịu) | **Customer**, **Driver** | Tiếng "pop" hoặc "ding" nhẹ nhàng khi có tin nhắn mới gửi đến trong màn hình chat đơn hàng (không phát khi tin do chính mình gửi đi). |
| **`confirm`** | `confirm.wav` / `.mp3` | WAV hoặc MP3 | 0.5s - 1.0s | **Không (Single shot)** | -14 đến -16 LUFS (Dứt khoát) | **Cả 3 app** | Âm thanh xác nhận hoàn tất thành công (thanh toán xong, bàn giao xong món ăn, giao hàng hoàn tất). |

---

## 3. Tiêu chuẩn Kỹ thuật Sản xuất Âm thanh (Production Guidelines)

1. **Format & Encoding:**
   - Ưu tiên **WAV PCM 16-bit 44.1kHz stereo/mono** cho âm ngắn (< 1s) để độ trễ giải mã (decoding latency) là 0ms.
   - Hoặc **MP3 CBR 192kbps** cho âm dài hơn để tối ưu kích thước gói cài đặt APK/IPA.
2. **Loop Seams (Khử giật âm vòng lặp):**
   - Với các âm lặp (`newOrder`, `driverOffer`), file âm thanh phải có khoảng lặng tự nhiên ở đuôi (tail silence) từ **0.3s đến 0.5s** trước khi chu kỳ lặp kế tiếp bắt đầu, tránh hiện tượng âm thanh bị đứt gãy hoặc phát đè lên nhau gây chói tai.
3. **Headroom & Normalization:**
   - True Peak tối đa không quá **-1.0 dBTP** để tránh méo tiếng (clipping) trên loa ngoài điện thoại công suất nhỏ.
4. **Cơ chế Fallback an toàn:**
   - Nếu môi trường phát không tìm thấy file hoặc native audio bị lỗi, hệ thống tự động:
     - Log cảnh báo an toàn trong `__DEV__`.
     - Kích hoạt rung cảnh báo (`haptic.warning()`) thay thế nếu haptics khả dụng.
     - Tuyệt đối không throw Exception làm sập app (Crash-free guarantee).
