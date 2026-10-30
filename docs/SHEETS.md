# Hướng Dẫn Sử Dụng & Quy Chuẩn Bottom Sheet & Dialog (`docs/SHEETS.md`)

Tài liệu này xác lập quy chuẩn kiến trúc, hướng dẫn lựa chọn giữa **Sheet (Bảng trượt đáy)**, **Dialog (Hộp thoại giữa)** và **Route Modal**, cùng quy tắc lồng sheet và bảng kiểm kê di chuyển modal trên toàn bộ các ứng dụng của Eatzy Mobile.

---

## 1. Cẩm nang lựa chọn: Sheet vs. Dialog vs. Route Modal

| Tiêu chí | Bottom Sheet (`Sheet`) | Center Dialog (`Dialog`) | Route Modal (`Stack.Screen presentation: "modal"`) |
| :--- | :--- | :--- | :--- |
| **Vị trí hiển thị** | Trượt từ đáy màn hình lên (có thể vuốt kéo linh hoạt) | Cố định ở chính giữa màn hình (Fade animation) | Toàn màn hình hoặc card trượt lên như một trang mới |
| **Mục đích sử dụng** | Chọn dữ liệu, danh sách tùy chọn, biểu mẫu ngắn/trung bình, bộ lọc, chi tiết xem nhanh | Xác nhận dứt khoát, cảnh báo quan trọng, hành động không thể hoàn tác, cấp quyền hệ thống | Luồng nghiệp vụ dài, nhiều bước (Multi-step onboarding, Checkout, Quên mật khẩu) |
| **Thao tác một tay** | **Rất tốt** (vùng ngón cái ở nửa dưới màn hình) | Trung bình (cần vươn ngón tay lên giữa màn hình) | Tốt (có header navigation và gesture vuốt mép) |
| **Hành vi đóng** | Vuốt xuống để đóng, chạm backdrop mờ, hoặc bấm nút Back Android | Chạm backdrop (nếu cho phép) hoặc bấm nút Hủy / Xác nhận | Bấm nút Đóng trên header hoặc vuốt mép màn hình |
| **Ví dụ trong Eatzy** | `CustomSelect`, `VoucherPickerSheet`, `DishOptionPickerSheet`, `OrderDetailModal` | `SwipeConfirmationModal` (Quẹt xác nhận), `LocationPermissionDisclosureModal` | Màn hình `(protected)/chat`, Màn hình `(public)/login` |

---

## 2. Bảng kiểm kê & trạng thái di chuyển Modal toàn hệ thống

| Ứng dụng | Tệp nguồn | Mục đích | Loại nội dung | Có ô nhập? | Trạng thái chuyển đổi | Lý do kiến trúc |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **UI Dùng chung** | `FloatingLabelInput.tsx` (`CustomSelect`) | Bộ chọn Dropdown (Tỉnh, Quận, Phường, Danh mục...) | Danh sách lựa chọn (`options[]`) | Không | **Đã chuyển sang `Sheet` + `SheetList`** | Kéo vuốt một tay, cuộn danh sách mượt mà với FlashList. Giữ nguyên 100% public API. |
| **UI Dùng chung** | `FloatingLabelInput.tsx` (`AddressFields`) | Bộ chọn địa chỉ bậc thang (Cascade Tỉnh → Quận → Phường) | Form chọn địa chỉ liên hoàn | Có (`street`) | **Đã nâng cấp tự động** qua `CustomSelect` | Khi chạm Tỉnh/Quận/Phường, sheet trượt lên chọn nhanh; ô số nhà dùng `FloatingLabelInput`. |
| **UI Dùng chung** | `SwipeConfirmationProvider.tsx` | Quẹt xác nhận các hành động nguy hiểm/quan trọng | Hộp thoại xác nhận quẹt (`SwipeToConfirm`) | Không | **Đã chuyển sang `Dialog`** | **Bắt buộc giữ hộp thoại giữa màn hình** để ngăn chặn vô tình vuốt trượt đóng nhầm. |
| **Restaurant** | `OrderDetailModal.tsx` | Xem nhanh chi tiết đơn bếp, món ăn và địa chỉ khách | Danh sách món ăn + Ghi chú | Không | **Đã chuyển sang `Sheet` + `SheetScrollView`** | Thiết kế dạng drawer xem nhanh, có nút đóng cố định ở `SheetFooter`, tự co giãn trên Tablet. |
| **Driver** | `OfferAlertModal.tsx` | Cảnh báo cuốc xe mới đến kèm đồng hồ đếm ngược | Thông tin điểm đón/trả + Nút Nhận/Bỏ | Không | **Đã chuyển sang `Sheet` (`dismissible={false}`)** | Nằm ở đáy màn hình, cấm vuốt đóng tình cờ để tài xế bắt buộc chọn Nhận hoặc Bỏ qua. |
| **Driver** | `LocationPermissionDisclosureModal.tsx` | Cảnh báo chính sách cấp quyền vị trí nền (Google Play) | Hộp thoại pháp lý minh bạch | Không | **Đã chuyển sang `Dialog`** | Google Play yêu cầu hộp thoại nổi bật giữa màn hình trước khi gọi popup hệ thống. |
| **UI Dùng chung** | `LoadingOverlay.tsx` | Lớp phủ xoay loading khi gọi API chặn | Full-screen spinner chặn tương tác | Không | **Giữ `<Modal>` native toàn màn hình** | Cần chặn 100% mọi tương tác cảm ứng lên toàn bộ màn hình và navigation tree. |

---

## 3. Bộ component Sheet trong `@repo/ui/sheets`

```tsx
import {
  Sheet,
  SheetHeader,
  SheetFooter,
  SheetScrollView,
  SheetList,
  SheetTextInput,
  VoucherPickerSheet,
  DishOptionPickerSheet,
} from "@repo/ui";
```

### A. API Component `Sheet`

| Prop | Kiểu dữ liệu | Mặc định | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `visible` | `boolean` | **Bắt buộc** | Trạng thái hiển thị (tương thích API của `<Modal visible>`). |
| `onClose` | `() => void` | **Bắt buộc** | Callback khi người dùng kéo xuống đóng, chạm backdrop hoặc bấm Back Android. |
| `onDismissed` | `() => void` | `undefined` | Callback khi animation đóng đã hoàn tất 100%. |
| `title` | `string` | `undefined` | Tiêu đề tự động render trên `SheetHeader`. |
| `subtitle` | `string` | `undefined` | Phụ đề nhỏ hiển thị dưới title. |
| `dismissible` | `boolean` | `true` | Cho phép kéo vuốt đóng và chạm backdrop đóng. Nếu `false`, chỉ đóng bằng nút bấm. |
| `snapPoints` | `(string \| number)[]` | `undefined` | Mảng các mốc chiều cao (ví dụ: `['50%', '85%']`). Nếu bỏ trống, sheet tự co giãn theo nội dung (`enableDynamicSizing={true}`). |
| `scrollable` | `boolean` | `false` | Nếu `true`, bọc nội dung trong `SheetScrollView`. |
| `footer` | `React.ReactNode` | `undefined` | Thanh nút CTA dính đáy có căn chỉnh an toàn Safe Area. |
| `maxWidth` | `number` | `600` (Tablet) | Chiều rộng tối đa trên màn hình lớn. Tránh tình trạng kéo giãn hết chiều ngang máy tính bảng. |
| `keyboardBehavior` | `"interactive"` \| `"extend"` | `"interactive"` | Hành vi khi bàn phím mở bên trong sheet. |

---

## 4. Quy tắc lồng Sheet (Sheet Stacking & Chaining Rules)

Khi một màn hình cần kích hoạt nhiều Sheet liên tiếp (Ví dụ: Tại màn hình Đặt hàng, khách bấm mở Sheet Chọn Voucher, sau đó từ danh sách lại muốn mở Sheet Chi tiết điều kiện):

1. **Quy tắc 1: Đóng tuần tự (Dismiss-then-Present - Khuyên dùng):**
   * Khi mở Sheet con, hãy gọi `setOpenParentSheet(false)` rồi mới mở `setOpenChildSheet(true)`.
   * Tránh việc mở đồng thời 2 backdrop làm màn hình bị tối đen quá mức.
2. **Quy tắc 2: Stacking Portal của `@gorhom/bottom-sheet`:**
   * Thư viện hỗ trợ xếp chồng tự nhiên thông qua `BottomSheetModalProvider`. Sheet mở sau sẽ tự động có `zIndex` cao hơn và nằm đè lên sheet trước.
   * Khi bấm nút Back Android, Sheet trên cùng sẽ được đóng trước, sau đó bấm tiếp Back mới đóng Sheet bên dưới.

---

## 5. Xử lý nút cứng Back trên Android & Triệt tiêu "Sheet ma"

1. **Nút Back Android:**
   * Trong component `Sheet`, một `BackHandler` listener được kích hoạt khi `visible === true`.
   * Khi người dùng bấm nút Back vật lý / cử chỉ vuốt Back từ cạnh máy:
     - `Sheet` sẽ gọi `onClose()` và `dismiss()`.
     - Đồng thời trả về `return true` để chặn không cho Expo Router điều hướng lùi màn hình.
2. **Triệt tiêu "Sheet ma" khi chuyển Route:**
   * `useEffect` cleanup trong `Sheet` luôn gọi `sheetModalRef.current?.dismiss()` khi component unmount.
   * Ngay cả khi màn hình cha bị unmount đột ngột (do `router.replace` hoặc logout), Sheet sẽ được dọn dẹp sạch sẽ khỏi Portal, không bao giờ để lại tàn dư che lấp màn hình mới.

---

## 6. Đáp ứng Tablet & Màn hình ngang (Landscape Responsiveness)

* Trên màn hình điện thoại (`width < 768px`): Sheet chiếm toàn bộ chiều rộng màn hình (`width: 100%`).
* Trên máy tính bảng / Tablet của Quán ăn (`width >= 768px`): 
  - Sheet tự động áp dụng `maxWidth: 600px` và `alignSelf: 'center'`.
  - Giúp giao diện gọn gàng, nằm ở trung tâm tầm nhìn của thu ngân / đầu bếp, không bị kéo dẹt thô thiển theo chiều ngang của màn hình 11-13 inch.
