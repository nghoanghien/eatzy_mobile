# Hệ thống Thông báo Trong App (In-App Notifications) - Sonner Native

Tài liệu này quy chuẩn hệ thống thông báo nổi (In-App Toast) trên toàn bộ hệ thống monorepo `eatzy_mobile` sử dụng thư viện `sonner-native` (chuẩn 60/120fps Reanimated 4 & Gesture Handler 3), thay thế hoàn toàn `NotificationProvider` tự viết cũ, duy trì 100% tính tương thích ngược cho các màn hình hiện có và tích hợp cơ chế bắt lỗi API tập trung cho TanStack Query v5.

---

## 1. Cấu trúc & Vị trí hiển thị (Provider & Toaster)

`Toaster` được nhúng tự động bên trong `<NotificationProvider>` tại tầng Root Layout (`app/_layout.tsx`) của cả 4 app (`customer`, `driver`, `restaurant`, `super-admin`):

```tsx
<GestureHandlerRootView style={{ flex: 1 }}>
  <SafeAreaProvider>
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <QueryProvider>
        <ThemeProvider defaultTheme="dark">
          <BottomSheetModalProvider>
            <NotificationProvider> {/* <-- Tích hợp Toaster của sonner-native */}
              <LoadingProvider>
                <SwipeConfirmationProvider>
                  <StatusBar style="light" />
                  <OfflineBanner />
                  <GlassTarget>
                    <Stack ... />
                  </GlassTarget>
                </SwipeConfirmationProvider>
              </LoadingProvider>
            </NotificationProvider>
          </BottomSheetModalProvider>
        </ThemeProvider>
      </QueryProvider>
    </KeyboardProvider>
  </SafeAreaProvider>
</GestureHandlerRootView>
```

### Ưu điểm vị trí đặt:
1. **Nằm trong `GestureHandlerRootView`:** Hỗ trợ vuốt ngón tay lên (`swipeToDismissDirection="up"`) để đóng toast mượt mà.
2. **Nằm trong `SafeAreaProvider`:** Tự động thụt lề dưới tai thỏ, Dynamic Island (`offset={48}`).
3. **Nằm dưới `BottomSheetModalProvider`:** Toast nổi đè lên trên Bottom Sheet khi sheet đang mở.
4. **Nằm ngoài `Stack`:** Toast không bị giật hay mất đi khi người dùng chuyển trang navigation.

---

## 2. Cách dùng Facade: `notify` và `useNotification`

### Cách 1: Dùng Facade `notify` trực tiếp (Khuyên dùng - Có thể gọi ở mọi nơi)
Có thể gọi trực tiếp trong component, hook, hoặc bên trong các hàm xử lý async, interceptor ngoài React:

```tsx
import { notify } from "@repo/ui";

// 1. Thành công (có rung nhẹ Haptic Success)
notify.success("Đặt đơn hàng thành công!");

// 2. Thất bại (có rung cảnh báo Haptic Error)
notify.error("Không thể kết nối máy chủ");

// 3. Cảnh báo (Haptic Warning)
notify.warning("Mã giảm giá sắp hết hạn", {
  description: "Hạn dùng đến 23:59 hôm nay",
});

// 4. Thông tin (Haptic Light) kèm nút bấm hành động
notify.info("Đã xóa món khỏi giỏ hàng", {
  action: {
    label: "Hoàn tác",
    onClick: () => restoreItem(),
  },
});

// 5. Thao tác async dài (Promise Toast)
notify.promise(uploadImagePromise, {
  loading: "Đang tải ảnh quán ăn...",
  success: "Tải ảnh thành công!",
  error: (err) => `Lỗi tải ảnh: ${err.message}`,
});

// 6. Đóng thông báo chủ động
notify.dismiss(toastId);
```

### Cách 2: Dùng hook `useNotification` (Tương thích 100% code cũ)
Các feature cũ đang dùng `useNotification()` không cần phải sửa đổi bất kỳ dòng code nào:

```tsx
import { useNotification } from "@repo/ui";

function ExportReportButton() {
  const { showNotification, hideNotification, notify } = useNotification();

  const handleExport = () => {
    // Kiểu chuỗi (mặc định success)
    showNotification("Xuất báo cáo doanh thu thành công!");

    // Kiểu object đầy đủ
    showNotification({
      message: "Xuất dữ liệu PDF hoàn tất",
      type: "success",
      format: "PDF", // Tự động chuyển thành description: "Định dạng: PDF"
      autoHideDuration: 4000,
    });
  };
}
```

---

## 3. Khử trùng (Deduplication) & Bảo mật (Data Sanitization)

### A. Khử trùng thông điệp trùng lặp
Khi mạng chập chờn hoặc người dùng bấm nút nhiều lần liên tiếp, hệ thống áp dụng cửa sổ khử trùng `DEDUPLICATION_WINDOW_MS = 2000ms` (cấu hình trong `@repo/config`). Nếu một thông điệp cùng loại (`type` + `message`) được phát ra trong vòng 2 giây, hệ thống sẽ **bỏ qua và tái sử dụng ID cũ**, ngăn chặn hiện tượng spam toast làm ngập màn hình.

### B. Tự động che giấu dữ liệu nhạy cảm (Sanitization)
Trước khi hiển thị lên màn hình hoặc đẩy vào log, chuỗi thông điệp được tự động lọc qua `sanitizeToastMessage`:
* **Bearer Token:** `Bearer eyJhbGci...` $\rightarrow$ `Bearer ***`
* **Số thẻ thanh toán 16 số:** `4111 2222 3333 4444` $\rightarrow$ `**** **** **** 4444`
* **Mật khẩu:** `"password": "secret"` $\rightarrow$ `"password": "***"`

---

## 4. Xử lý Lỗi API Tập trung (TanStack Query v5 + `getErrorMessage`)

Trước đây, mỗi màn hình phải tự `catch (err)` và tự nghĩ ra thông điệp báo lỗi tiếng Việt. Hiện tại, toàn bộ mutation và query của TanStack Query đã được nối với bộ xử lý lỗi tập trung qua `MutationCache` và `QueryCache` trong `@repo/lib`:

```
API Error (Axios / Backend) 
   │
   ▼
getErrorMessage(error) ──> Ánh xạ mã lỗi (400, 401, 403, 404, 500...), Network, Timeout
   │
   ▼
handleGlobalQueryError() ──> Kiểm tra điều kiện (skipGlobalError, offline, canceled, isUserInitiated)
   │
   ▼
notify.error(message) ──> Hiển thị Toast + Rung Haptic Error
```

### Các quy tắc xử lý:
1. **Mutation tự động bật Toast:** Bất kỳ mutation nào gặp lỗi (500, 400, mất mạng, timeout) sẽ tự động hiện 1 toast thông báo lỗi tiếng Việt chuẩn.
2. **Tắt toast tự động cho mutation đặc thù (`meta.skipGlobalError`):**
   Nếu màn hình muốn tự render thông báo lỗi trên UI (ví dụ form đăng nhập có text lỗi đỏ dưới ô input), chỉ cần thêm `meta: { skipGlobalError: true }`:
   ```tsx
   const loginMutation = useMutation({
     mutationFn: authApi.login,
     meta: { skipGlobalError: true }, // Không bật toast toàn cục, để màn hình tự setError()
   });
   ```
3. **Ghi đè thông điệp lỗi (`meta.errorMessage`):**
   ```tsx
   const updateStoreMutation = useMutation({
     mutationFn: storeApi.update,
     meta: { errorMessage: "Không thể lưu thông tin quán. Vui lòng thử lại sau!" },
   });
   ```
4. **Bỏ qua lỗi ngầm:**
   * Request bị hủy (`CanceledError`) $\rightarrow$ Không toast.
   * Lỗi mất mạng khi mutation đang ở trạng thái tạm dừng chờ kết nối lại (`isPaused = true`) $\rightarrow$ Không toast (vì đã có `OfflineBanner` thông báo).
   * Query chạy ngầm (refetch tự động khi vào lại app) $\rightarrow$ Không toast. Chỉ khi query có `meta: { isUserInitiated: true }` (như người dùng kéo vuốt Pull-to-Refresh) thì mới bật toast khi thất bại.

---

## 5. Quy tắc Nên / Không nên dùng Toast (UX Guidelines)

| Nên dùng Toast | Không nên dùng Toast |
| :--- | :--- |
| Thành công của hành động quan trọng do người dùng kích hoạt (Đặt đơn, Áp dụng voucher, Nạp tiền ví, Đổi mật khẩu). | Các thay đổi nhỏ đã phản hồi trực tiếp trên UI (Bấm tăng giảm số lượng món `+ / -`, gõ text vào form, chạm tab). |
| Lỗi mạng, lỗi máy chủ, lỗi thanh toán khi người dùng chủ động bấm nút thực hiện. | Lỗi fetch dữ liệu chạy nền tự động khi người dùng không bấm gì. |
| Thông báo có nút hành động phụ (Hoàn tác xóa món, Xem đơn hàng vừa đặt). | Cảnh báo mang tính gián đoạn nguy cấp cần người dùng dừng lại xác nhận (hãy dùng `<Dialog>`). |

---

## 6. Giới hạn Hiển thị đối với `<Modal>` Native

Do cơ chế của hệ điều hành (iOS `UIModalPresentationController` và Android `Dialog Window`), một thành phần nằm trong React Native Root View không thể vẽ đè lên trên một `<Modal>` native toàn màn hình.

* **Đối với Bottom Sheet (`@gorhom/bottom-sheet`):** Toast hiển thị **hoàn toàn đè lên trên Sheet** mà không bị che khuất.
* **Đối với các modal còn dùng `<Modal>` native:**
  1. `LoadingOverlay`: Là spinner chặn tương tác toàn màn hình trong lúc xử lý tác vụ, đóng lại trước khi kết quả trả về.
  2. `Dialog` (xác nhận quẹt / cấp quyền vị trí): Nằm cố định giữa màn hình, sau khi bấm nút thì dialog đóng và toast sẽ xuất hiện bình thường.
  3. Nếu cần hiển thị thông báo trong lúc một modal đang mở, hãy đóng modal trước khi gọi `notify`, hoặc chuyển modal đó sang `Sheet`.
