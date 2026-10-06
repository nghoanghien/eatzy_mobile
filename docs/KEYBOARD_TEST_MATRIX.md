# Ma trận kiểm thử bàn phím và nhập liệu di động (Keyboard & Form Test Matrix)

Tài liệu này xác định kịch bản kiểm thử thủ công chi tiết trên các dòng máy thật (iOS & Android) để nghiệm thu bộ component xử lý bàn phím (`KeyboardAwareScreen`, `StickyComposer`, `useFocusChain`) cùng tính năng Chat (`OrderChatView`) của Eatzy Mobile.

---

## 1. Môi trường kiểm thử & Thiết bị mục tiêu (Target Environments)

| Nền tảng | Phân khúc thiết bị | Ví dụ thiết bị mẫu | Phương thức điều hướng | Bàn phím IME | Chế độ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **iOS** | Màn nhỏ / Nút Home | iPhone SE 2022 / iPhone 8 | Phím Home vật lý | Bàn phím mặc định iOS (Vietnamese Telex) | Dark / Light |
| **iOS** | Màn lớn / Dynamic Island | iPhone 14 Pro / 15 Pro Max | Thanh cử chỉ (Home Indicator Bar) | iOS Telex / VNI | Dark / Light |
| **Android** | Màn nhỏ / Phổ thông | Samsung Galaxy A14 / Xiaomi Redmi Note | Điều hướng 3 nút cổ điển (3-button navigation) | Gboard / Samsung Keyboard | Dark |
| **Android** | Màn lớn / Flagship | Google Pixel 7/8, Samsung S23/S24 | Điều hướng cử chỉ tràn viền (Gesture navigation) | Gboard / Laban Key | Dark |
| **Tablet** | Máy tính bảng Quán | iPad Air 11" / Galaxy Tab S8 (Landscape/Portrait) | Cử chỉ + Bàn phím ngoài (Magic Keyboard / Bluetooth) | Hardware Keyboard + Gboard | Dark |

---

## 2. Ma trận kịch bản kiểm thử chi tiết (Test Cases)

### A. Màn hình Chat (`CustomerChatScreen`, `DriverChatScreen`, `OrderChatView`)

| Mã kịch bản | Mô tả tình huống | Thao tác thực hiện | Kỳ vọng đạt chuẩn |
| :--- | :--- | :--- | :--- |
| **TC-CHAT-01** | Bàn phím mở lên khi gõ tin nhắn | Chạm vào ô nhập tin nhắn tại màn hình chat | `StickyComposer` trượt lên khớp sát đỉnh bàn phím theo thời gian thực (60/120fps), **không nhảy giật**, **không có khoảng trống thừa** giữa ô nhập và bàn phím. |
| **TC-CHAT-02** | Bàn phím đóng lại | Kéo danh sách tin nhắn xuống (`keyboardDismissMode="on-drag"`) hoặc chạm vùng ngoài | Bàn phím thu lại mượt mà; `StickyComposer` hạ xuống đáy và tự động có padding an toàn cho thanh Home Bar / 3 nút điều hướng. |
| **TC-CHAT-03** | Giữ vị trí đọc khi có tin nhắn mới | Đang cuộn lên đọc tin nhắn cũ trong lịch sử (> 80px từ đáy), đối tác gửi tin nhắn mới đến | Danh sách **giữ nguyên vị trí đọc**, KHÔNG bị giật cuộn xuống đáy; hiển thị nút pill nổi "Có tin nhắn mới 👇". Chạm vào pill thì mới cuộn mượt xuống đáy. |
| **TC-CHAT-04** | Tự cuộn khi người dùng ở sát đáy | Đang ở đáy danh sách (tin mới nhất), đối tác gửi tin nhắn đến | Danh sách tự động cuộn hiển thị tin nhắn mới mà không cần thao tác thêm. |
| **TC-CHAT-05** | Tự cuộn khi chính mình gửi tin | Đang ở bất kỳ vị trí nào, gõ tin nhắn và bấm "Gửi" | Danh sách luôn tự động cuộn xuống đáy để xem tin nhắn vừa gửi và trạng thái gửi (`pending` -> `sent`). |
| **TC-CHAT-06** | Ô nhập tự giãn nhiều dòng | Gõ đoạn văn bản dài 3-5 dòng vào ô nhập | Chiều cao ô nhập tăng dần tự động (auto-expanding) tối đa 120px; khi vượt quá 120px thì nội dung bên trong tự cuộn, không đẩy vỡ bố cục màn hình. |
| **TC-CHAT-07** | Nút gửi vô hiệu hóa | Ô nhập rỗng hoặc chỉ toàn dấu cách/xuống dòng | Nút gửi ở trạng thái vô hiệu hóa (màu xám mờ, bấm không kích hoạt gửi). Khi có ít nhất 1 ký tự thực, nút chuyển màu xanh sáng và sẵn sàng bấm. |
| **TC-CHAT-08** | Gõ tiếng Việt Telex / VNI (Composing Text) | Gõ các từ tiếng Việt phức tạp: `tiếng việt`, `thưởng thức`, `quán ăn ngon`, `trước` bằng Laban Key, Gboard, iOS keyboard | Các ký tự gõ không bị mất dấu, không lặp ký tự (ví dụ không bị `tieesng việt`), không nhấp nháy con trỏ khi đang ghép nguyên âm/phụ âm. |
| **TC-CHAT-09** | Lưu nháp tin nhắn khi chuyển màn hình | Gõ dở "Tôi đang đợi ở sảnh..." nhưng back về trang chủ, sau đó vào lại phòng chat của cùng đơn hàng đó | Ô nhập vẫn hiển thị nguyên vẹn nội dung nháp "Tôi đang đợi ở sảnh...", con trỏ đặt ở cuối câu. |
| **TC-CHAT-10** | Chip tin nhắn nhanh của Tài xế | Bấm vào chip "Tôi đang lấy món..." hoặc "Đã tới điểm giao" | Nội dung tin nhắn nhanh lập tức điền vào ô soạn thảo, kèm rung phản hồi nhẹ (Haptic), thanh chip nằm trên ô nhập và không bị bàn phím che khuất. |
| **TC-CHAT-11** | Nút gọi điện cho khách hàng | Bấm icon điện thoại tại header chat | Kích hoạt mở ứng dụng gọi điện thoại native (`tel:0912345678`) bình thường, không xung đột với trạng thái bàn phím. |

---

### B. Màn hình Biểu mẫu & Nhập liệu (`KeyboardAwareScreen`, `useFocusChain`, `MobileLoginForm`)

| Mã kịch bản | Mô tả tình huống | Thao tác thực hiện | Kỳ vọng đạt chuẩn |
| :--- | :--- | :--- | :--- |
| **TC-FORM-01** | Chuỗi chuyển ô nhập tuần tự (Focus Chain) | Tại màn Đăng nhập: focus vào ô Email -> bấm nút "Tiếp theo / Next" trên bàn phím mềm | Bàn phím không đóng lại (`blurOnSubmit={false}`); con trỏ tự động chuyển mượt sang ô Mật khẩu. |
| **TC-FORM-02** | Kết thúc chuỗi nhập liệu | Đang ở ô cuối cùng (Mật khẩu), bàn phím hiển thị phím "Xong / Done" -> bấm phím này | Bàn phím tự động đóng lại hoặc kích hoạt submit form đăng nhập. |
| **TC-FORM-03** | Ô đang focus không bị che khuất | Mở bàn phím trên máy màn hình nhỏ (iPhone SE hoặc Android 5.5") khi đang nhập ô ở nửa dưới màn hình | Màn hình tự động cuộn để ô nhập đang focus luôn nằm cao hơn mép trên bàn phím một khoảng cách an toàn tối thiểu 24-40px. |
| **TC-FORM-04** | Nút bấm chính (CTA) vẫn thao tác được | Bàn phím đang mở, người dùng chạm vào nút "Đăng nhập" hoặc nút liên kết "Quên mật khẩu" | Nút bấm phản hồi ngay lập tức (`keyboardShouldPersistTaps="handled"`), người dùng không cần phải bấm 2 lần (lần 1 để tắt phím, lần 2 để bấm nút). |
| **TC-FORM-05** | Form hồ sơ / địa chỉ nhiều trường | Cuộn form nhiều trường (Tên, Số điện thoại, Số nhà, Phường/Xã, Ghi chú) | Toàn bộ các trường cuộn mượt mà; chạm vào bất kỳ trường nào thì trường đó tự trượt vào tầm nhìn rõ ràng. |

---

### C. Màn hình Tablet & Xoay ngang (Landscape & External Hardware Keyboard)

| Mã kịch bản | Mô tả tình huống | Thao tác thực hiện | Kỳ vọng đạt chuẩn |
| :--- | :--- | :--- | :--- |
| **TC-TAB-01** | App Quán xoay ngang màn hình (Landscape) | Đặt tablet ở chế độ ngang, mở màn hình đăng nhập hoặc cập nhật món ăn | Giao diện tự căn chỉnh; khi bàn phím ảo xuất hiện chiếm 50% chiều cao màn hình, `KeyboardAwareScreen` cuộn ô nhập lên trung tâm nhìn thấy. |
| **TC-TAB-02** | Kết nối bàn phím vật lý ngoài (Hardware Keyboard) | Kết nối bàn phím Bluetooth hoặc Apple Magic Keyboard vào tablet | Chiều cao bàn phím ảo bằng 0 hoặc chỉ có thanh accessory bar nhỏ; giao diện không sinh ra khoảng trống đen/trắng thừa ở đáy. Bấm phím Tab chuyển ô nhập mượt mà. |

---

### D. Hệ điều hành Android: Edge-to-Edge & Điều hướng cử chỉ vs 3 nút

| Mã kịch bản | Mô tả tình huống | Thao tác thực hiện | Kỳ vọng đạt chuẩn |
| :--- | :--- | :--- | :--- |
| **TC-AND-01** | Thanh điều hướng 3 nút (Back, Home, Recents) | Mở màn hình chat trên thiết bị Android đang dùng 3 nút ảo | Khi bàn phím đóng: ô nhập nằm ngay trên thanh 3 nút (+ padding safe area). Khi bàn phím mở: ô nhập dính sát đỉnh bàn phím, thanh 3 nút bị che hoặc đổi màu tự nhiên, không bị khoảng đệm đen hay trắng thừa. |
| **TC-AND-02** | Thanh điều hướng cử chỉ (Gesture Navigation Bar) | Mở chat trên Android 13/14/15 bật Gesture Navigation | Cạnh đáy giao diện tràn viền mượt mà; animation bàn phím trượt lên đồng bộ với cử chỉ hệ thống. |
| **TC-AND-03** | Vuốt Back khi bàn phím đang mở | Đang mở bàn phím ở màn hình chat, thực hiện cử chỉ vuốt Back từ mép màn hình | Lần vuốt đầu tiên đóng bàn phím; lần vuốt thứ hai thoát màn hình chat (hành vi Android chuẩn). |

---

## 3. Tiêu chí nghiệm thu hoàn tất (Sign-off Criteria)

1. [x] **0 lỗi TypeScript Strict:** Chạy `pnpm check-types` đạt 19/19 packages thành công.
2. [x] **100% Unit test xanh:** Bộ test pure logic `keyboardAndChat.test.ts` (16 test cases) và toàn bộ 53 test UI pass.
3. [ ] **Trải nghiệm trên máy thật (Dev Client):**
   - Không xuất hiện khoảng trống thừa (blank gap) giữa composer và bàn phím.
   - Không bị mất ký tự hay lỗi dấu khi gõ tiếng Việt có dấu.
   - Không bị giật cuộn khi người dùng đang đọc tin cũ mà có tin mới gửi đến.
