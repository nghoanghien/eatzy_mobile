# Root Providers Architecture & Configuration

Tài liệu này mô tả chi tiết thứ tự lồng các Provider tại Root Layout (`app/_layout.tsx`) của toàn bộ các ứng dụng trong monorepo Eatzy Mobile (`customer`, `driver`, `restaurant`, `super-admin`), cùng cấu hình cử chỉ, bàn phím, bottom sheet và Edge-to-Edge trên Android.

---

## 1. Cây phân cấp Provider (Provider Hierarchy)

Thứ tự lồng chuẩn mực được áp dụng đồng bộ trên cả 4 ứng dụng:

```tsx
<GestureHandlerRootView style={{ flex: 1 }}>
  <SafeAreaProvider>
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <QueryProvider>
        <ThemeProvider defaultTheme="dark">
          <BottomSheetModalProvider>
            <NotificationProvider>
              <LoadingProvider>
                <SwipeConfirmationProvider>
                  <StatusBar style="light" />
                  <OfflineBanner />
                  <GlassTarget>
                    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
                      <Stack.Screen name="index" />
                      <Stack.Screen name="(public)" />
                      <Stack.Screen name="(protected)" />
                    </Stack>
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

---

## 2. Lý giải thứ tự từng Provider

| Thứ tự | Provider | Trách nhiệm | Lý do đặt ở vị trí này |
| :--- | :--- | :--- | :--- |
| **1 (Ngoài cùng)** | `<GestureHandlerRootView>` | Quản lý hệ thống nhận diện cử chỉ (Pan, Pinch, Tap, Drag) của `react-native-gesture-handler`. | **Bắt buộc bọc ngoài cùng** theo tài liệu chính thức để mọi thao tác kéo vuốt của `@gorhom/bottom-sheet`, SwipeToConfirm và Navigation hoạt động chuẩn xác trên cả iOS & Android. |
| **2** | `<SafeAreaProvider>` | Tính toán vùng an toàn của thiết bị (tai thỏ, Dynamic Island, home indicator bar, thanh 3 nút Android). | Nằm ngay dưới GestureHandler để cung cấp context insets cho toàn bộ app và các tầng modal/sheet. |
| **3** | `<KeyboardProvider>` | Lắng nghe sự kiện bàn phím native, quản lý `windowSoftInputMode` và đồng bộ animation 60/120fps. | Nằm dưới SafeAreaProvider để nhận diện insets, đồng thời bao bọc navigator và forms để `KeyboardStickyView`, `KeyboardAwareScrollView` hoạt động ở mọi màn hình. |
| **4** | `<QueryProvider>` | Quản lý cache và truy vấn dữ liệu TanStack Query v5. | Đặt trên tầng UI Theme để dữ liệu có sẵn cho toàn bộ components và error boundaries. |
| **5** | `<ThemeProvider>` | Cung cấp Design Tokens màu sắc, typography và chế độ dark/light. | Bao bọc toàn bộ UI để màu sắc nhất quán. |
| **6** | `<BottomSheetModalProvider>` | Quản lý portal hiển thị các Bottom Sheet trượt từ đáy của `@gorhom/bottom-sheet`. | **Nằm bên trong ThemeProvider** để kế thừa màu sắc/theme, đồng thời **bọc ngoài Stack Navigator** để khi Sheet mở ra bằng Portal, nó **hiển thị đè lên trên Tab Bar** mà không bao giờ bị Tab Bar che lấp. |
| **7** | `<NotificationProvider>` | Toast notifications / In-app alerts (`sonner-native`). | Tích hợp `<Toaster />` của `sonner-native`, nằm trong GestureHandler để vuốt tắt và trong SafeArea để tự động né tai thỏ; cung cấp facade `notify` và giữ tương thích 100% `useNotification`. |
| **8** | `<LoadingProvider>` | Lớp phủ loading toàn cục khi thực hiện tác vụ chặn (blocking mutation). | Nằm trên Stack navigator để có thể che phủ màn hình khi cần. |
| **9** | `<SwipeConfirmationProvider>` | Quản lý modal xác nhận cử chỉ vuốt (Swipe To Confirm) bằng Dialog giữa màn hình. | Nằm trên Stack navigator. |
| **10** | `<StatusBar>` & `<OfflineBanner>` | Hiển thị thanh trạng thái và cảnh báo mất kết nối mạng. | Cập nhật phản hồi tức thời theo trạng thái mạng/giao diện. |
| **11 (Trong cùng)** | `<GlassTarget>` & `<Stack>` | Container hiệu ứng kính mờ (Liquid Glass) và Expo Router Stack Navigator. | Nơi render các route màn hình cụ thể. |

---

## 3. Cấu hình Android Edge-to-Edge & `softwareKeyboardLayoutMode`

### A. Trước khi cấu hình
- Trước đây, trong `app.json` của cả 4 app không khai báo tường minh thuộc tính `softwareKeyboardLayoutMode`. Theo mặc định của Expo SDK, giá trị ngầm định là `"resize"` (`adjustResize`).
- Việc không kết hợp với `KeyboardProvider` có thể dẫn đến việc khi Android bật chế độ hiển thị tràn viền (Edge-to-Edge) trên Android 14/15, hệ điều hành cố gắng co kích thước cửa sổ (`adjustResize`) không đồng bộ với bàn phím, gây ra hiện tượng giật cục hoặc khoảng trắng thừa ở thanh điều hướng 3 nút.

### B. Sau khi cấu hình
- Thêm `KeyboardProvider` với hai props:
  - `statusBarTranslucent={true}`: Cho phép status bar trong suốt, hỗ trợ giao diện tràn viền native.
  - `navigationBarTranslucent={true}`: Cho phép navigation bar trong suốt để bàn phím trượt lên mượt mà từ mép đáy màn hình mà không bị giật bởi thanh 3 nút hoặc thanh cử chỉ Android.
- `BottomSheetModal` kết hợp với `android_keyboardInputMode="adjustResize"` và `keyboardBehavior="interactive"` giúp ô nhập liệu trong Sheet (Voucher, Tìm kiếm địa chỉ) trượt lên êm ái khi bàn phím mở.
- **Tác động lên các màn khác:** Không làm vỡ layout của các màn hình hiện tại do các màn hình đều được bảo vệ bởi `SafeAreaView` từ `react-native-safe-area-context` và tokens chuẩn.
