# Khắc phục lỗi Build & Cài đặt App Android trên Thiết bị Thật

Tài liệu này tổng hợp các lỗi thực tế đã gặp trong quá trình biên dịch (Gradle build), cài đặt APK qua ADB, và kết nối Metro Server trên thiết bị thật.

---

## Lỗi 1: `INSTALL_FAILED_UPDATE_INCOMPATIBLE` khi cài APK

### 1. Hiện tượng
Khi chạy lệnh cài đặt APK qua adb hoặc `expo run:android`, terminal báo lỗi:
```
Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: Existing package com.eatzy.restaurant signatures do not match newer version]
```

### 2. Nguyên nhân
Trên thiết bị Android đã có sẵn một phiên bản app được cài trước đó với chữ ký số (keystore signature) khác với phiên bản vừa build (ví dụ do đổi máy tính build, đổi debug keystore, hoặc app cũ cài từ bản release). Android chặn cài đè để bảo vệ bảo mật.

### 3. Cách khắc phục
Gỡ cài đặt hoàn toàn app cũ trên máy trước khi cài đặt bản mới:
```powershell
# Gỡ cài đặt app tương ứng:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" uninstall com.eatzy.restaurant
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" uninstall com.eatzy.driver
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" uninstall com.eatzy.customer

# Sau đó chạy lệnh cài lại:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r <đường_dẫn_file_apk>
```

---

## Lỗi 2: Không load được Javascript Bundle (Lỗi màn hình đỏ / "Unable to load script")

### 1. Hiện tượng
App mở lên nhưng báo lỗi không kết nối được tới Metro Bundler:
```
Unable to load script. Make sure you're either running a Metro server or that your bundle 'index.android.bundle' is packaged correctly.
```

### 2. Nguyên nhân
1. **Lệch cổng Metro giữa các app trong Monorepo**:
   - Eatzy chia 3 cổng riêng biệt:
     - Customer: `8081`
     - Driver: `8082`
     - Restaurant: `8083`
   - Tuy nhiên, app React Native debug mặc định luôn cố gắng kết nối tới `localhost:8081`. Do đó, app Restaurant sẽ không tìm thấy Metro ở cổng 8081!
2. **Điện thoại hiểu `localhost` là chính nó**:
   - Khi chạy qua Wi-Fi (không cắm dây), `localhost` trên điện thoại Android trỏ vào loopback của chính máy điện thoại, không trỏ về máy tính.
3. **Windows Firewall chặn mạng Wi-Fi (Public Network)**:
   - Nếu mạng Wi-Fi trên Windows được xếp vào loại `Public`, Firewall sẽ drop toàn bộ gói tin đến (ping bị 100% packet loss, chặn cổng 8081/8082/8083).
4. **Router bật AP Isolation**: Router Wi-Fi cô lập các thiết bị nội bộ khiến điện thoại không ping được IP máy tính.

### 3. Cách khắc phục

#### Phương án 1: Dùng cáp USB (Khuyên dùng – Ổn định nhất 100%)
Mở một cửa sổ PowerShell/Terminal riêng trên máy tính và chạy lệnh đảo cổng ADB:
```powershell
# Đối với Restaurant:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8083 tcp:8083
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8081 tcp:8083

# Đối với Driver:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8082 tcp:8082

# Đối với Customer:
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8081 tcp:8081
```
*Lưu ý: Chạy lệnh này trên terminal riêng của bạn để adb server duy trì cổng forward suốt buổi làm việc.*

#### Phương án 2: Kết nối không dây qua cùng Wi-Fi
1. **Chuyển mạng Wi-Fi trên Windows sang chế độ Private** (để Windows mở cổng Firewall cho mạng LAN):
   Chạy PowerShell với quyền Admin:
   ```powershell
   Get-NetConnectionProfile
   Set-NetConnectionProfile -Name "<Tên_Wifi_Đang_Dùng>" -NetworkCategory Private
   ```
2. **Cấu hình IP máy tính vào Dev Menu của app trên điện thoại**:
   - Mở app trên điện thoại, lắc nhẹ máy để mở **React Native Dev Menu**.
   - Chọn mục **Change Bundle Location** (hoặc **Settings** -> **Debug server host & port for device**).
   - Nhập: `<Địa_chỉ_IPv4_Máy_Tính>:<Cổng_Tương_Ứng>` (Ví dụ: `192.168.1.39:8083`).
   - Bấm **OK**, sau đó bấm **Reload**.

---

## Lỗi 3: Gradle báo thiếu `sdk.dir` (Android SDK not found)

### 1. Hiện tượng
Khi chạy build trong thư mục android, Gradle báo lỗi:
```
SDK location not found. Define location with an ANDROID_HOME environment variable or by setting the sdk.dir path in your project's local properties file.
```

### 2. Cách khắc phục
Tạo file `local.properties` tại thư mục `apps/<app_name>/android/local.properties` với nội dung đường dẫn SDK trên máy (chú ý dùng dấu gạch chéo `/` hoặc gạch chéo kép `\\`):
```properties
sdk.dir=C:\\Users\\OWNER\\AppData\\Local\\Android\\Sdk
```

---

## Lỗi 4: Gradle Daemon bị treo hoặc chiếm dụng bộ nhớ

### 1. Hiện tượng
Build bị đơ ở 99% hoặc báo lỗi bộ nhớ JVM heap space (`OutOfMemoryError`).

### 2. Cách khắc phục
Dừng toàn bộ các Gradle Daemons đang chạy ngầm và dọn cache:
```powershell
cd apps/<app_name>/android
./gradlew --stop
./gradlew clean
```
Sau đó khởi động lại lệnh build.
