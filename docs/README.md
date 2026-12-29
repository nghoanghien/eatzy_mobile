# Trung Tâm Tài Liệu & Cẩm Nang Kỹ Thuật Eatzy Mobile (Documentation Hub)

Chào mừng bạn đến với hệ thống tài liệu kỹ thuật của dự án **Eatzy Mobile Monorepo**. Nơi đây lưu trữ toàn bộ các nguyên tắc kiến trúc, quy chuẩn phát triển (guidelines), và cẩm nang xử lý sự cố (troubleshooting) để hỗ trợ việc phát triển bền vững và nhất quán.

---

## 🗂 Cấu trúc Thư mục Tài liệu

```
eatzy_mobile/docs/
├── README.md                               <-- (Tài liệu này) Bảng chỉ mục tổng quan
├── BUILD_RELEASE.md                        <-- 📦 Build và cài 4 app bản release từ đầu
│
├── guidelines/                             <-- 📘 NGUYÊN TẮC PHÁT TRIỂN & CHUẨN MỰC
│   ├── MONOREPO_BEST_PRACTICES.md          <-- Tra cứu shared packages, tránh viết lại code có sẵn
│   ├── API_AND_CENTRALIZED_MOCK.md         <-- Cơ chế mock toàn cục (@repo/mock), chuẩn TanStack Query
│   └── STATE_AND_COMPONENT_DESIGN.md       <-- Phân tách UI/Data state, phòng ngừa lỗi FlashList view recycling
│
├── troubleshooting/                        <-- 🛠 XỬ LÝ SỰ CỐ & LỖI THƯỜNG GẶP
│   ├── ANDROID_BUILD_AND_INSTALL.md        <-- Lỗi Gradle build, adb install, reverse port Metro
│   ├── BUTTON_SPAM_AND_MUTATIONS.md        <-- Chống spam click, double-tap, xử lý mutation race conditions
│   ├── KEYBOARD_AND_INPUTS.md              <-- Bàn phím che input, SheetTextInput trong BottomSheet
│   └── COMMON_ERRORS_LOG.md                <-- Sổ nhật ký ghi lại các lỗi mới phát sinh và cách fix
│
└── deep-dives/ (Tài liệu chi tiết trước đây)
    ├── BACKGROUND_LOCATION.md              <-- Cơ chế định vị nền cho app Tài xế (Driver)
    ├── KEYBOARD_TEST_MATRIX.md             <-- Ma trận kiểm thử bàn phím trên các thiết bị
    ├── NOTIFICATIONS_IN_APP.md             <-- Hệ thống chuông báo & thông báo Dynamic Island
    ├── PUSH_NOTIFICATIONS.md               <-- Thông báo đẩy khi app đã tắt (Firebase), cách bật
    ├── ROOT_PROVIDERS.md                   <-- Cấu trúc các Provider bọc ở Root layout
    ├── SHEETS.md                           <-- Hướng dẫn xây dựng BottomSheet & Drawer
    ├── SYNC.md                             <-- Cơ chế đồng bộ dữ liệu thời gian thực
    └── TECHNOLOGY_AUDIT_REPORT.md          <-- Báo cáo kiểm định công nghệ toàn dự án
```

---

## 🚀 Các Lưu Ý Quan Trọng Nhất (Quick Reference)

### 1. Về Tầng API & Dữ liệu Mock
- **Quy tắc vàng**: **Chỉ cần gọi đúng API từ `@repo/api`** (ví dụ `orderApi.getMyRestaurantOrders`).
- **Không mock cục bộ**: Toàn bộ dữ liệu mock đã được tích hợp tập trung trong `@repo/mock` (`mockDb`) và tự động được `mockAdapter.ts` đánh chặn. Khi kết nối Backend thật, app tự động chạy với server thật mà không cần sửa code giao diện.
- 👉 [Xem chi tiết tại API_AND_CENTRALIZED_MOCK.md](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/docs/guidelines/API_AND_CENTRALIZED_MOCK.md)

### 2. Về Monorepo & Shared Packages
- **Quy tắc vàng**: **"Check Before Code"**. Luôn kiểm tra các packages dùng chung (`@repo/ui`, `@repo/lib`, `@repo/store`, `@repo/hooks`, `@repo/types`) trước khi tạo mới component hay hàm logic.
- Không tự format tiền tệ `toLocaleString` -> Dùng `formatVnd` từ `@repo/lib`.
- Không tự cài Toast/Haptic riêng -> Dùng `toast` và `haptic` từ `@repo/ui`.
- 👉 [Xem chi tiết tại MONOREPO_BEST_PRACTICES.md](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/docs/guidelines/MONOREPO_BEST_PRACTICES.md)

### 3. Về Quản lý State & FlashList View Recycling
- Không lưu `useState` bên trong các item cell của `List` (`renderItem`) để tránh lỗi FlashList tái sử dụng view làm rò rỉ trạng thái.
- Luôn truyền `extraData={activeTab}` khi danh sách lọc theo tab.
- 👉 [Xem chi tiết tại STATE_AND_COMPONENT_DESIGN.md](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/docs/guidelines/STATE_AND_COMPONENT_DESIGN.md)

### 4. Về Cài đặt App & Debug trên Máy thật
- Khi gặp lỗi `INSTALL_FAILED_UPDATE_INCOMPATIBLE`: Gỡ cài đặt app cũ bằng lệnh `adb uninstall <package_name>` rồi cài lại.
- Khi không tải được script Metro: Chạy lệnh chuyển tiếp cổng `adb reverse tcp:8083 tcp:8083` (hoặc 8082 cho Driver, 8081 cho Customer).
- 👉 [Xem chi tiết tại ANDROID_BUILD_AND_INSTALL.md](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/docs/troubleshooting/ANDROID_BUILD_AND_INSTALL.md)

---

## 📝 Cách Bổ Sung Lỗi hoặc Lưu Ý Mới
Khi bạn phát hiện hoặc xử lý thành công một vấn đề mới:
1. Mở file [COMMON_ERRORS_LOG.md](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/docs/troubleshooting/COMMON_ERRORS_LOG.md).
2. Thêm một mục theo cấu trúc: Mã lỗi, Hiện tượng, Nguyên nhân, Giải pháp.
3. Nếu vấn đề mang tính nguyên tắc kiến trúc chung, bổ sung thêm tài liệu vào thư mục `guidelines/`.
