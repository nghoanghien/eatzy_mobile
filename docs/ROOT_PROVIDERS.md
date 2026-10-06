# Root Providers Architecture & Configuration

Tài liệu này mô tả chi tiết thứ tự lồng các Provider tại Root Layout (`app/_layout.tsx`) của toàn bộ các ứng dụng trong monorepo Eatzy Mobile (`customer`, `driver`, `restaurant`, `super-admin`), cùng cấu hình bàn phím và Edge-to-Edge trên Android.

---

## 1. Cây phân cấp Provider (Provider Hierarchy)

Thứ tự lồng chuẩn mực được áp dụng đồng bộ trên cả 4 ứng dụng:

```tsx
<SafeAreaProvider>
  <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
    <QueryProvider>
      <ThemeProvider defaultTheme="dark">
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
      </ThemeProvider>
    </QueryProvider>
  </KeyboardProvider>
</SafeAreaProvider>
```

---

## 2. Lý giải thứ tự từng Provider

| Thứ tự | Provider | Trách nhiệm | Lý do đặt ở vị trí này |
| :--- | :--- | :--- | :--- |
| **1 (Ngoài cùng)** | `<SafeAreaProvider>` | Tính toán vùng an toàn của thiết bị (tai thỏ, dynamic island, home indicator bar, thanh điều hướng Android). | Phải nằm ở mức cao nhất để mọi thành phần con (kể cả KeyboardProvider) có thể truy xuất insets chính xác. |
| **2** | `<KeyboardProvider>` | Lắng nghe các sự kiện bàn phím từ native module, quản lý `windowSoftInputMode` và đồng bộ animation 60/120fps. | Nằm ngay dưới `SafeAreaProvider` để tiếp cận thông số insets, đồng thời bao bọc toàn bộ navigator và form components để hook `useKeyboardAnimation`, `KeyboardStickyView`, `KeyboardAwareScrollView` hoạt động ở mọi màn hình. |
| **3** | `<QueryProvider>` | Quản lý cache và truy vấn TanStack Query v5. | Đặt trên tầng UI Theme để dữ liệu có sẵn cho toàn bộ components và error boundaries. |
| **4** | `<ThemeProvider>` | Cung cấp Design Tokens màu sắc, typography và chế độ dark/light. | Bao bọc toàn bộ UI và Notification để màu sắc nhất quán. |
| **5** | `<NotificationProvider>` | Toast notifications / In-app alerts. | Cho phép bắn thông báo nổi toàn app từ bất kỳ component con nào. |
| **6** | `<LoadingProvider>` | Lớp phủ loading toàn cục khi thực hiện tác vụ chặn (blocking mutation). | Nằm trên Stack navigator để có thể che phủ màn hình khi cần. |
| **7** | `<SwipeConfirmationProvider>` | Quản lý modal xác nhận cử chỉ vuốt (Swipe To Confirm). | Nằm trên Stack navigator. |
| **8** | `<StatusBar>` & `<OfflineBanner>` | Hiển thị thanh trạng thái và cảnh báo mất kết nối mạng. | Cập nhật phản hồi tức thời theo trạng thái mạng/giao diện. |
| **9 (Trong cùng)** | `<GlassTarget>` & `<Stack>` | Container hỗ trợ hiệu ứng kính mờ (Liquid Glass) và Expo Router Stack Navigator. | Nơi render các route màn hình cụ thể. |

---

## 3. Cấu hình Android Edge-to-Edge & `softwareKeyboardLayoutMode`

### A. Trước khi cấu hình
- Trước đây, trong `app.json` của cả 4 app không khai báo tường minh thuộc tính `softwareKeyboardLayoutMode`. Theo mặc định của Expo SDK, giá trị ngầm định là `"resize"` (`adjustResize`).
- Việc không kết hợp với `KeyboardProvider` có thể dẫn đến việc khi Android bật chế độ hiển thị tràn viền (Edge-to-Edge) trên Android 14/15, hệ điều hành cố gắng co kích thước cửa sổ (`adjustResize`) không đồng bộ với bàn phím, gây ra hiện tượng giật cục hoặc khoảng trắng thừa ở thanh điều hướng 3 nút.

### B. Sau khi cấu hình
- Thêm `KeyboardProvider` với hai props:
  - `statusBarTranslucent={true}`: Cho phép status bar trong suốt, hỗ trợ giao diện tràn viền native.
  - `navigationBarTranslucent={true}`: Cho phép navigation bar trong suốt để bàn phím trượt lên mượt mà từ mép đáy màn hình mà không bị giật bởi thanh 3 nút hoặc thanh cử chỉ Android.
- `react-native-keyboard-controller` tự động quản lý chế độ `SOFT_INPUT_ADJUST_RESIZE` thông qua hook `useResizeMode()` tích hợp sẵn, giúp animation bàn phím trên Android mượt tương đương iOS (60-120fps).
- **Tác động lên các màn khác:** Không làm vỡ layout của các màn hình hiện tại do các màn hình đều được bảo vệ bởi `SafeAreaView` từ `react-native-safe-area-context` và tokens chuẩn.
