# Nhật Ký Lỗi & Giải Pháp Xử Lý (Common Errors Logbook)

Tài liệu này đóng vai trò như một **sổ tay tra cứu nhanh** ghi lại các sự cố, lỗi phát sinh trong quá trình phát triển dự án Eatzy Mobile và cách giải quyết tương ứng.

> **Quy ước**: Khi bạn phát hiện hoặc giải quyết một lỗi mới trong tương lai, hãy bổ sung một mục mới vào tài liệu này theo mẫu chuẩn bên dưới.

---

## Mẫu ghi chép lỗi mới (Template)

```markdown
### [MÃ-LỖI] Tiêu đề ngắn gọn về lỗi
- **Thời điểm**: YYYY-MM-DD
- **Phạm vi**: [apps/restaurant | apps/driver | apps/customer | packages/*]
- **Hiện tượng**: Mô tả triệu chứng khi chạy app hoặc khi biên dịch.
- **Nguyên nhân**: Phân tích kỹ thuật lý do xảy ra lỗi.
- **Giải pháp**: Các bước sửa code hoặc lệnh terminal để khắc phục.
- **Tài liệu tham khảo**: Link file liên quan.
```

---

## Danh mục Sự cố đã ghi nhận & Xử lý

### [ERR-001] Lỗi Type LucideIcon khi truyền component Icon
- **Phạm vi**: `OrderTabs.tsx`, `RestaurantBottomNav.tsx`
- **Hiện tượng**: TypeScript báo lỗi `Type 'LucideIcon' is not assignable to type 'React.FC<...>'` do sự khác biệt giữa generic validation của Lucide React Native và React 18 types.
- **Nguyên nhân**: Interface `TabConfig` định nghĩa kiểu icon quá nghiêm ngặt (`React.FC<{ size: number; color: string }>`).
- **Giải pháp**: Chuyển kiểu `icon` trong cấu hình Tab sang `any` hoặc `React.ComponentType<any>`.

---

### [ERR-002] Lỗi `ModernHeader` thiếu `icon` trong `leftAction`
- **Phạm vi**: `RestaurantPlaceholderScreen.tsx`
- **Hiện tượng**: Truyền `leftAction={{ icon: ArrowLeft, onPress: ... }}` gây lỗi TypeScript vì `ModernHeaderProps.leftAction` chỉ chấp nhận `{ label: string, onPress: () => void }`.
- **Nguyên nhân**: `ModernHeader` được chuẩn hóa nhận `label` hiển thị kiểu nút điều hướng văn bản (Text action).
- **Giải pháp**: Cập nhật prop thành `leftAction={{ label: "« Đơn hàng", onPress: () => router.replace(...) }}`.

---

### [ERR-003] Lỗi Mock trùng lặp & Code dư thừa trong Hook
- **Phạm vi**: `useRestaurantOrders.ts`
- **Hiện tượng**: Hook chứa mảng dữ liệu `MOCK_RESTAURANT_ORDERS` cục bộ và chứa cả state giao diện `activeTab`, `selectedOrder`, `formatVnd`.
- **Nguyên nhân**: Ban đầu viết dồn chung để test nhanh màn hình, chưa tách bạch giữa Data Layer và UI Layer.
- **Giải pháp**:
  - Tách mappers sang `order.mappers.ts`.
  - Xóa toàn bộ mock cục bộ; để `orderApi` tự động đi qua `mockAdapter.ts` và truy vấn vào `@repo/mock` tập trung.
  - Chuyển `activeTab`, `selectedOrder` về màn hình `orders.tsx`.
  - Tải `counts.pending` vào `RestaurantBottomNav` tự động.

---

### [ERR-004] Lỗi che phủ Bottom Navigation không cần thiết
- **Phạm vi**: `orders.tsx`, `OrderDetailDrawer.tsx`
- **Hiện tượng**: Drawer mở ra phải gọi hook `useBottomNav` để ẩn thanh điều hướng bằng animation.
- **Nguyên nhân**: Nghĩ rằng thanh điều hướng nổi sẽ đè lên Drawer. Nhưng thực tế `OrderDetailDrawer` dùng `@gorhom/bottom-sheet` (`BottomSheetModal`) gắn ở Root Portal, nên nó **tự động nằm đè lên trên thanh nav kèm backdrop làm mờ**.
- **Giải pháp**: Xóa hoàn toàn `useBottomNav` khỏi `OrderDetailDrawer`, để hành vi xếp lớp (layering) diễn ra tự nhiên theo đúng tiêu chuẩn Native Modal.

---

### [ERR-005] Lỗi FlashList View Recycling làm rò rỉ trạng thái
- **Phạm vi**: `List.tsx`, `OrderCard.tsx`
- **Hiện tượng**: Khi cuộn nhanh qua nhiều đơn hàng, các thẻ có thể bị hiển thị sai dữ liệu của thẻ trước đó.
- **Nguyên nhân**: Thẻ con chứa state nội bộ hoặc không có `extraData` khi chuyển đổi tab.
- **Giải pháp**:
  - Giữ `OrderCard` là **Pure Stateless Component** (bọc trong `React.memo`, không có `useState`).
  - Truyền `extraData={activeTab}` vào `<List />`.
  - Luôn dùng `keyExtractor={(item) => item.id}` với ID duy nhất.

---

### [ERR-006] Lỗi không load script ("Unable to load script") khi mở app qua Wi-Fi
- **Phạm vi**: `apps/restaurant`, `apps/driver`, `apps/customer`
- **Hiện tượng**: Chạy `pnpm dev:restaurant` trên máy tính, mở app debug trên điện thoại cùng mạng Wi-Fi thì app báo màn hình đỏ: *"Unable to load script. Make sure you're either running Metro (run 'npx react-native start') or that your bundle 'index.android.bundle' is packaged correctly for release."*
- **Nguyên nhân**:
  1. **Lệch cổng Metro**: Monorepo phân cổng riêng cho từng app (`restaurant` chạy cổng `8083`, `driver` cổng `8082`, `customer` cổng `8081`). Nhưng React Native Debug APK theo mặc định luôn kết nối tới `localhost:8081`.
  2. **Android `localhost` không trỏ tới máy tính**: Trên điện thoại Android, `localhost` (127.0.0.1) là chính điện thoại. Nếu không có `adb reverse` qua cáp USB, điện thoại không biết Metro server ở đâu.
  3. **Windows Firewall chặn mạng Public**: Nếu kết nối Wi-Fi trên Windows đang được đặt là `NetworkCategory: Public`, tường lửa sẽ tự động chặn toàn bộ yêu cầu kết nối từ thiết bị LAN (kể cả ping).
  4. **AP Isolation trên Router Wi-Fi**: Một số modem bật tính năng cô lập client, không cho 2 thiết bị Wi-Fi giao tiếp với nhau.
- **Giải pháp**:
  - **Cách 1 (USB Cable - Khuyên dùng)**: Cắm cáp USB và mở terminal chạy `adb reverse tcp:8083 tcp:8083` (và `adb reverse tcp:8081 tcp:8083`).
  - **Cách 2 (Wi-Fi không dây)**:
    - Chuyển mạng Windows sang Private: `Set-NetConnectionProfile -Name "<Tên_Wifi>" -NetworkCategory Private`.
    - Mở Dev Menu (lắc điện thoại) -> Chọn **Change Bundle Location** -> Nhập `<IP_LAN_Máy_Tính>:8083` (ví dụ `192.168.1.39:8083`) -> Bấm **OK** rồi **Reload**.
