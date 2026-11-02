# Khắc phục Lỗi Bàn phím che Ô Input & Thao tác trong BottomSheet

Tài liệu này ghi lại các lỗi về bàn phím ảo (Virtual Keyboard) trên iOS & Android khi người dùng nhập liệu trong Form, Modal, và BottomSheet.

---

## 1. Hiện tượng thường gặp

1. **Bàn phím che khuất ô nhập liệu**: Khi bấm vào ô TextInput ở nửa dưới màn hình, bàn phím trồi lên che mất ô đang gõ, người dùng không thấy được nội dung mình vừa nhập.
2. **Kẹt ô Input trong BottomSheet (`@gorhom/bottom-sheet`)**: Dùng thẻ `TextInput` mặc định của React Native bên trong BottomSheet khiến việc scroll bị giật hoặc bàn phím đẩy toàn bộ sheet ra khỏi màn hình.
3. **Android Keyboard che mất nút Submit**: Trên Android, bàn phím nổi lên đè lên các nút ở chân trang thay vì đẩy nội dung lên.

---

## 2. Các giải pháp chuẩn hóa trong Eatzy

### Giải pháp 1: Luôn dùng `SheetTextInput` bên trong BottomSheet / Modal
Khi tạo Form nhập liệu trong bất kỳ Drawer hoặc BottomSheet nào:
- ❌ **Không dùng**: `import { TextInput } from 'react-native';`
- ✅ **Bắt buộc dùng**:
  ```tsx
  import { SheetTextInput } from "@repo/ui"; // Được bọc từ @gorhom/bottom-sheet

  <SheetTextInput
    value={reason}
    onChangeText={setReason}
    placeholder="Nhập lý do cụ thể..."
    className="bg-dark-surface border border-dark-border rounded-2xl p-4 text-white"
  />
  ```
- **Lý do**: `SheetTextInput` tự động đồng bộ cử chỉ kéo vuốt của sheet với sự kiện mở/đóng bàn phím native của hệ điều hành, đảm bảo sheet tự động trượt lên để hiển thị ô input.

---

### Giải pháp 2: Cấu hình `KeyboardProvider` tại Root Layout
Toàn bộ 3 ứng dụng của Eatzy được bọc bởi `KeyboardProvider` tại `app/_layout.tsx`:
```tsx
import { KeyboardProvider } from "@repo/ui";

export default function RootLayout() {
  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      {/* Cây ứng dụng */}
    </KeyboardProvider>
  );
}
```

---

### Giải pháp 3: Thu nhỏ bàn phím an toàn khi bấm ra ngoài (`dismissKeyboard`)
Để tránh bàn phím bị kẹt khi người dùng chuyển tab hoặc bấm nút gửi:
```tsx
import { Keyboard } from "react-native";

const handleSubmit = () => {
  Keyboard.dismiss(); // Tắt bàn phím trước khi xử lý hành động
  ...
};
```

---

### Giải pháp 4: Cấu hình `android:windowSoftInputMode` trong Android Manifest
Trong file `android/app/src/main/AndroidManifest.xml`:
```xml
<activity
  android:name=".MainActivity"
  android:windowSoftInputMode="adjustResize"
  ...
/>
```
- Giá trị `adjustResize` đảm bảo cửa sổ ứng dụng tự động co lại khi bàn phím xuất hiện, tránh việc bàn phím che lấp các thành phần giao diện ở chân trang.
