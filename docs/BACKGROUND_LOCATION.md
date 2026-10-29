# Dịch Vụ Định Vị Nền Cho Tài Xế Eatzy (Background Location Service)

Tài liệu thiết kế kỹ thuật, luồng kiến trúc, chính sách quyền riêng tư, giải trình duyệt cửa hàng (Apple App Review & Google Play), và hợp đồng API backend cho tính năng định vị chạy nền của ứng dụng `driver` trong hệ thống `eatzy_mobile`.

---

## 1. Kiến Trúc & Sơ Đồ Luồng Dữ Liệu

### 1.1. Bối cảnh & Vấn đề kỹ thuật
Khi tài xế khóa màn hình hoặc chuyển sang ứng dụng bản đồ điều hướng của bên thứ ba (Google Maps, Apple Maps) trong quá trình di chuyển:
- Tiến trình JavaScript của ứng dụng React Native bị hệ điều hành (iOS / Android) đưa vào trạng thái tạm dừng (`Suspended`) để bảo tồn năng lượng.
- Các kết nối giao diện React (WebSocket STOMP, React Context, state hooks) ngừng hoạt động, khiến khách hàng nhìn thấy vị trí tài xế bị đóng băng.
- **Giải pháp**: Tích hợp `expo-location` kết hợp `expo-task-manager` với tiến trình Headless chạy độc lập ngoài cây React UI, bảo đảm định vị và gửi tọa độ liên tục.

### 1.2. Sơ đồ luồng dữ liệu (Mermaid)

```mermaid
flowchart TD
    subgraph NativeOS ["Hệ Điều Hành (iOS / Android)"]
        GPS["Bộ thu GPS / GNSS"]
        FGS["Android Foreground Service (Sticky Notification)"]
        IOSInd["iOS Blue Status Bar / Pill Indicator"]
    end

    subgraph HeadlessTask ["Headless Task (driverLocationTask)"]
        DefineTask["TaskManager.defineTask (Module Scope)"]
        Filter["Bộ Lọc Điểm (Accuracy <= 65m, Bounds, Freshness)"]
        MMKVQueue["Hàng Đợi Vòng MMKV (Max 50 points, FIFO)"]
        AuthCheck["Kiểm Tra Token Nền (ensureValidToken)"]
        SingleFlight["Single-Flight Refresh Token (SecureStore AFTER_FIRST_UNLOCK)"]
        Backoff["Exponential Backoff (2s -> 60s)"]
    end

    subgraph UI ["Giao Diện React UI"]
        OnlineToggle["Nút Bật / Tắt Online"]
        DisclosureModal["Hộp Thoại Giải Thích Nổi Bật (Prominent Disclosure)"]
        Service["DriverLocationService (start, stop, setMode)"]
        ZustandStore["Driver Store (isOnline, authFailedInBackground)"]
    end

    subgraph Backend ["Hạ Tầng Backend"]
        RESTBatch["POST /api/v1/driver/locations/batch"]
        DB["Cơ sở dữ liệu & Dispatch Engine (Khử trùng theo DriverID + Timestamp)"]
    end

    GPS -->|"Vị trí thực"| DefineTask
    DefineTask --> Filter
    Filter -->|"Điểm hợp lệ"| MMKVQueue
    MMKVQueue --> Backoff
    Backoff -->|"Kiểm tra Auth"| AuthCheck
    AuthCheck -->|"Nếu thiếu token RAM"| SingleFlight
    SingleFlight -->|"Gửi lô vị trí"| RESTBatch
    RESTBatch --> DB

    OnlineToggle -->|"Tài xế bấm Online"| DisclosureModal
    DisclosureModal -->|"Đồng ý"| Service
    Service -->|"Khởi động task nền"| DefineTask
    Service --> FGS
    Service --> IOSInd
    AuthCheck -.->|"Refresh thất bại"| ZustandStore
```

---

## 2. Bảng Cấu Hình Quyền (Permissions Matrix)

### 2.1. Android (`AndroidManifest.xml` qua `app.json`)
| Quyền | Mục đích | Lý do khai báo |
|---|---|---|
| `ACCESS_FINE_LOCATION` | Tọa độ GPS chính xác cao | Định vị làn đường và cung đường thực tế của tài xế |
| `ACCESS_COARSE_LOCATION` | Tọa độ tương đối qua mạng di động/WiFi | Hỗ trợ bắt sóng nhanh khi tài xế trong hầm/tòa nhà |
| `ACCESS_BACKGROUND_LOCATION` | Định vị khi app đóng hoặc chạy nền | Theo dõi hành trình giao hàng khi tài xế khóa máy hoặc dùng Google Maps |
| `FOREGROUND_SERVICE` | Chạy tiến trình dịch vụ phía trước | Yêu cầu bắt buộc từ Android 9+ để chạy task nền bền bỉ |
| `FOREGROUND_SERVICE_LOCATION` | Định danh kiểu dịch vụ vị trí | Yêu cầu bảo mật bắt buộc từ Android 14 (API level 34) |
| `POST_NOTIFICATIONS` | Hiển thị thông báo trên khay hệ thống | Hiển thị thông báo cố định của Foreground Service theo quy định Google Play |

### 2.2. iOS (`Info.plist` qua `app.json`)
| Khóa cấu hình | Giá trị | Chuỗi giải trình hiển thị người dùng |
|---|---|---|
| `NSLocationWhenInUseUsageDescription` | Tiếng Việt | "Eatzy Driver cần vị trí của bạn để hiển thị đơn hàng gần bạn và điều hướng tuyến đường giao món." |
| `NSLocationAlwaysAndWhenInUseUsageDescription` | Tiếng Việt | "Eatzy Driver cần quyền vị trí nền để cập nhật lộ trình giao hàng cho khách ngay cả khi bạn tắt màn hình hoặc dùng ứng dụng bản đồ khác." |
| `NSLocationAlwaysUsageDescription` | Tiếng Việt | "Eatzy Driver sử dụng vị trí nền liên tục trong ca làm việc để tự động điều phối đơn hàng và chia sẻ vị trí cho khách hàng." |
| `UIBackgroundModes` | `["location"]` | Cho phép app tiếp tục nhận tín hiệu CoreLocation khi app ở background |

---

## 3. Quản Lý Năng Lượng & Hai Chế Độ Vận Hành (Battery Optimization)

Cấu hình chi tiết được chuẩn hóa tại `@repo/config`:

| Thuộc tính | Chế độ `online_idle` (Chờ đơn) | Chế độ `on_delivery` (Đang giao hàng) | Lý do lựa chọn kỹ thuật |
|---|---|---|---|
| **Mục đích** | Tài xế đang chờ cuốc xe gần | Đang di chuyển lấy món / giao khách | Cân bằng tối ưu giữa thời lượng pin và độ mượt hiển thị |
| **Độ chính xác (`accuracy`)** | `Balanced` (Cấp 3: ~100m) | `High` (Cấp 4: ~10m) | Chờ đơn chỉ cần bán kính nhận cuốc; giao đơn cần dẫn đường chi tiết |
| **Khoảng cách cập nhật (`distanceInterval`)** | `25 mét` | `10 mét` | Khi đứng chờ không kích hoạt GPS liên tục; khi chạy xe mượt theo từng ngã rẽ |
| **Khoảng thời gian (`timeInterval`)** | `15.000 ms` (15 giây) | `5.000 ms` (5 giây) | Giảm 70% số lần bật chip GPS khi chờ đơn |
| **Tiêu đề thông báo Android** | "Eatzy Driver đang sẵn sàng" | "Eatzy Driver đang giao đơn" | Minh bạch trạng thái theo yêu cầu của Google Play |
| **Chỉ báo iOS (`showsBackgroundLocationIndicator`)** | `true` | `true` | Hiện thanh/viên thuốc màu xanh trên thanh trạng thái |
| **Kiểu phương tiện iOS (`activityType`)** | `AutomotiveNavigation` | `AutomotiveNavigation` | Tối ưu hóa thuật toán GPS cho xe máy/ô tô di chuyển |
| **Tự động tạm dừng iOS (`pausesUpdatesAutomatically`)** | `false` | `false` | Tránh iOS tự động ngắt kết nối khi tài xế dừng đèn đỏ lâu |

---

## 4. Xử Lý Xác Thực Chạy Nền & Đánh Đổi Bảo Mật

### 4.1. Vấn đề Access Token trong RAM
Trong kiến trúc bảo mật của Eatzy Mobile:
- `access_token` được lưu trữ hoàn toàn trên RAM bộ nhớ ứng dụng.
- Khi hệ điều hành tạm dừng hoặc đánh thức tiến trình ở nền (Headless Mode), RAM có thể đã bị giải phóng hoặc `access_token` bị hết hạn sau 15 phút.
- Task nền không thể dựa vào trạng thái RAM của React tree.

### 4.2. Giải pháp Single-Flight Refresh qua SecureStore
- Khi `driverLocationTask` phát hiện token trống hoặc nhận mã lỗi `401 Unauthorized` từ API:
  - Task gọi `ensureValidToken()` từ `@repo/api`.
  - Cơ chế **Single-Flight** khóa cờ `isRefreshing = true` để chống tình trạng gửi hai yêu cầu refresh song song (gây hủy hiệu lực refresh token nếu server bật cơ chế Token Rotation).
  - Refresh token được đọc từ `expo-secure-store`.
  - Sau khi lấy được `access_token` mới, lưu trở lại RAM và tiếp tục gửi gói vị trí.

### 4.3. Đánh đổi bảo mật của `keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK`
- Mặc định của iOS Keychain là `WHEN_UNLOCKED` (chỉ truy cập được khi màn hình điện thoại đang mở).
- Nếu giữ nguyên mặc định: Khi tài xế khóa màn hình bỏ điện thoại vào túi, iOS sẽ khóa Keychain, khiến task nền không đọc được refresh token và làm gián đoạn cập nhật vị trí.
- **Quyết định kỹ thuật**: Cấu hình `keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK`.
- **Đánh giá rủi ro**:
  - Dữ liệu được bảo vệ bằng phần cứng (Secure Enclave) cho đến khi người dùng nhập mật khẩu/FaceID lần đầu tiên sau khi khởi động máy.
  - Trong ca làm việc của tài xế, máy luôn luôn ở trạng thái đã mở khóa lần đầu.
  - Mức độ bảo vệ này đạt chuẩn an toàn cao cho refresh token của ứng dụng logistics/giao hàng, đồng thời đảm bảo dịch vụ định vị nền không bị gián đoạn.
- **Xử lý khi Refresh Token hết hạn vĩnh viễn**:
  - Task nền dừng ngay lập tức (`Location.stopLocationUpdatesAsync`).
  - Ghi cờ `authFailedInBackground: true` vào MMKV storage của tài xế.
  - Ngay khi tài xế mở lại ứng dụng, hệ thống hiển thị thông báo yêu cầu đăng nhập lại và chuyển về màn hình đăng nhập, không thực hiện retry vô hạn gây hao pin.

---

## 5. Chính Sách Điều Phối Với Kênh Realtime STOMP (Chống Gửi Trùng)

Eatzy Mobile áp dụng chính sách rõ ràng:
1. **Headless Background Task (REST)** là nguồn dữ liệu chuẩn mực nhất:
   - Chạy độc lập, không phụ thuộc vào vòng đời của giao diện hay tình trạng ngắt kết nối WebSocket của hệ điều hành.
   - Gửi các gói gộp lô (batch) lên `/api/v1/driver/locations/batch`.
2. **Kênh STOMP (`/app/driver/location`)**:
   - Chỉ hoạt động khi ứng dụng ở Foreground VÀ WebSocket đang kết nối mở.
   - Dùng để đồng bộ độ trễ thấp (<1s) cho bản đồ thời gian thực của màn hình nội bộ.
3. **Quy tắc khử trùng tại Backend**:
   - Mọi bản ghi vị trí (cả STOMP lẫn REST) đều mang thuộc tính `timestamp` (thời điểm ghi nhận phần cứng GPS).
   - Backend sử dụng khóa định danh phức hợp: `idempotency_key = driver_id + "_" + timestamp`.
   - Nếu bản ghi cùng timestamp đã tồn tại trong cơ sở dữ liệu thời gian thực (Redis / TimescaleDB), bản ghi trùng sẽ bị bỏ qua một cách an toàn.

---

## 6. Văn Bản Giải Trình Đề Xuất Cho Duyệt Store

### 6.1. Google Play Console (Form khai báo Vị trí chạy nền - Background Location Declaration)
- **Câu hỏi 1: Mục đích chính của việc truy cập vị trí chạy nền?**
  > "Eatzy Driver là ứng dụng dành riêng cho đối tác tài xế giao nhận đồ ăn. Ứng dụng cần truy cập vị trí chạy nền để liên tục cập nhật lộ trình di chuyển của tài xế theo thời gian thực cho khách hàng và nhà hàng khi tài xế khóa màn hình hoặc chuyển sang ứng dụng Google Maps để xem chỉ đường. Ngoài ra, vị trí nền giúp hệ thống tự động điều phối các đơn hàng gần vị trí tài xế nhất."
- **Câu hỏi 2: Tính năng này có thể hoạt động nếu chỉ cấp quyền 'Khi dùng ứng dụng' không?**
  > "Không. Khi tài xế di chuyển trên đường, màn hình điện thoại thường xuyên tắt để tiết kiệm pin hoặc tài xế sử dụng ứng dụng bản đồ dẫn đường ngoài. Nếu không có quyền chạy nền, hệ thống điều phối sẽ mất dấu tài xế, khách hàng không thể theo dõi đơn hàng, và hệ thống không thể tự động phát hiện tài xế đã đến nhà hàng hoặc điểm giao hàng."
- **Câu hỏi 3: Người dùng có được thông báo rõ ràng không?**
  > "Có. Ứng dụng hiển thị màn hình Giải thích nổi bật (Prominent Disclosure Modal) trước khi kích hoạt hộp thoại hệ thống. Khi dịch vụ chạy, một thông báo cố định (Foreground Service Notification) liên tục hiển thị trên khay thông báo Android với nút bấm cho phép tài xế dừng chia sẻ vị trí bất kỳ lúc nào."

### 6.2. Apple App Store Review (Ghi chú đánh giá `UIBackgroundModes = ["location"]`)
> **Reviewer Notes for Location Background Mode:**
> "Eatzy Driver requires background location updates exclusively for active on-duty delivery drivers.
> 1. When a driver switches their status to 'Online' or is engaged in an active order delivery, the app tracks continuous location updates using CoreLocation with `activityType = .automotiveNavigation`.
> 2. This ensures accurate live delivery tracking for customers and restaurant partners while the driver locks their device or uses navigation turn-by-turn apps (e.g. Apple Maps).
> 3. The blue background location indicator (`showsBackgroundLocationIndicator = true`) is prominently displayed on the status bar.
> 4. Location tracking immediately halts when the driver toggles their status to 'Offline' or logs out. No background tracking occurs when offline."

---

## 7. Kịch Bản Video Demo Phục Vụ Kiểm Duyệt (Video Demo Script)

Khi quay video demo gửi kèm cho Google Play Reviewer và Apple Reviewer:
1. **Bước 1 (Màn hình đăng nhập)**: Đăng nhập tài khoản tài xế thử nghiệm.
2. **Bước 2 (Trạng thái Ngoại tuyến ban đầu)**: Mở màn hình chính, chỉ rõ công tắc "Đang Ngoại Tuyến", dịch vụ định vị nền chưa kích hoạt, không có biểu tượng định vị trên thanh trạng thái.
3. **Bước 3 (Hộp thoại giải thích nổi bật)**: Bấm vào nút "Bật Online". Màn hình xuất hiện Modal "Chia Sẻ Vị Trí Chạy Nền" giải thích rõ: Mục đích, Chế độ nền khi tắt màn hình/mở Google Maps, và Cam kết dừng ngay khi Offline.
4. **Bước 4 (Cấp quyền hệ thống)**: Bấm "Tôi Hiểu & Đồng Ý". Chọn "Cho phép khi dùng ứng dụng", sau đó chọn "Luôn cho phép" (Allow all the time) trong hộp thoại hệ thống tiếp theo.
5. **Bước 5 (Trực tuyến & Chỉ báo nền)**: Công tắc chuyển sang "Đang Sẵn Sàng Nhận Đơn".
   - *Trên Android*: Vuốt thanh thông báo xuống để cho Reviewer thấy thông báo Foreground Service cố định "Eatzy Driver đang sẵn sàng".
   - *Trên iOS*: Viên thuốc / thanh màu xanh xuất hiện trên Dynamic Island hoặc thanh trạng thái.
6. **Bước 6 (Khóa màn hình & Mở Google Maps)**:
   - Khóa màn hình trong 30 giây rồi mở lại.
   - Mở ứng dụng Google Maps, sau đó quay lại Eatzy Driver để thấy số lượng tọa độ vẫn được gửi đều đặn.
7. **Bước 7 (Dừng dịch vụ)**: Bấm "Nghỉ ngơi" (Chuyển sang Ngoại tuyến). Chỉ rõ thông báo hệ thống và chỉ báo nền biến mất hoàn toàn.

---

## 8. Hướng Dẫn Tài Xế Tắt Tối Ưu Hóa Pin Theo Từng Hãng Android

Một số nhà sản xuất Android (OEM) có cơ chế quản lý năng lượng tích cực (Task Killers) có thể vô hiệu hóa tác vụ nền của tài xế. Dưới đây là hướng dẫn khắc phục:

### 8.1. Samsung (One UI)
1. Vào **Cài đặt** > **Ứng dụng** > Chọn **Eatzy Driver**.
2. Chọn mục **Pin** > Đặt thành **Không giới hạn** (Unrestricted).
3. Vào **Chăm sóc thiết bị** > **Pin** > **Giới hạn sử dụng dưới nền** > Đảm bảo Eatzy Driver không nằm trong danh sách "Ứng dụng ở chế độ ngủ sâu".

### 8.2. Xiaomi / Redmi / POCO (MIUI / HyperOS)
1. Nhấn giữ biểu tượng **Eatzy Driver** > Chọn **Thông tin ứng dụng**.
2. Bật mục **Tự khởi chạy** (Autostart).
3. Chọn **Tiết kiệm pin** > Chọn **Không hạn chế** (No restrictions).
4. Mở danh sách ứng dụng gần đây (Recents) > Nhấn giữ Eatzy Driver và chọn biểu tượng **Khóa** để không bị xóa khi dọn RAM.

### 8.3. OPPO / Realme / OnePlus (ColorOS / OxygenOS)
1. Vào **Cài đặt** > **Quản lý ứng dụng** > Chọn **Eatzy Driver**.
2. Chọn **Mức sử dụng pin** > Bật **Cho phép hoạt động dưới nền** và **Cho phép tự khởi chạy**.
3. Tắt tính năng "Đóng băng ứng dụng khi không sử dụng".

### 8.4. Vivo / iQOO (Funtouch OS)
1. Vào **Cài đặt** > **Pin** > **Mức tiêu thụ pin dưới nền cao**.
2. Tìm **Eatzy Driver** và bật cho phép.

---

## 9. Hợp Đồng Backend - `TODO(backend)`

Đội backend cần hiện thực endpoint tiếp nhận lô vị trí từ app Driver theo đặc tả sau:

### Endpoint: `POST /api/v1/driver/locations/batch`

#### Headers
```http
Content-Type: application/json
Authorization: Bearer <access_token>
X-Client-Platform: mobile
```

#### Request Body Schema
```json
{
  "locations": [
    {
      "latitude": 10.776889,
      "longitude": 106.700806,
      "accuracy": 12.5,
      "altitude": 10.2,
      "heading": 45.0,
      "speed": 8.5,
      "timestamp": 1700000000000
    },
    {
      "latitude": 10.777120,
      "longitude": 106.701050,
      "accuracy": 11.0,
      "altitude": 10.5,
      "heading": 48.0,
      "speed": 9.2,
      "timestamp": 1700000005000
    }
  ],
  "sentAt": 1700000005500
}
```

#### Quy tắc xử lý Backend:
1. **Idempotency & Khử trùng**: Sử dụng cặp khóa `(driver_id, timestamp)` để tránh ghi trùng nếu gói dữ liệu được gửi lại sau khi mất mạng.
2. **Cập nhật vị trí hiện tại (Current Location)**: Lấy bản ghi có `timestamp` lớn nhất trong lô để cập nhật vào Redis Geo / bộ nhớ đệm cho hệ thống Radar quét đơn.
3. **Lưu vết lộ trình (Location History)**: Lưu các điểm vào bảng nhật ký hành trình để phục vụ tính toán quãng đường và hiển thị bản đồ cho khách.
4. **Phản hồi**:
```json
{
  "statusCode": 200,
  "message": "Cập nhật lô vị trí thành công",
  "data": {
    "receivedCount": 2,
    "processedAt": 1700000005650
  }
}
```

---

## 10. Ma Trận Kiểm Thử Thủ Công Trên Thiết Bị Thật (Manual Testing Matrix)

| STT | Kịch bản kiểm thử | Các bước thực hiện | Kết quả mong đợi |
|---|---|---|---|
| 1 | Khởi động & Đối soát mồ côi | Mở app khi `isOnline = false`, kiểm tra xem có task chạy ngầm không | Task nền tắt hoàn toàn, không có thông báo Foreground Service |
| 2 | Quy trình Prominent Disclosure | Bấm "Bật Online" khi chưa cấp quyền nền | Hiện hộp thoại giải thích nổi bật với đầy đủ thông tin mục đích và nút đồng ý |
| 3 | Quyền Foreground-only | Tài xế từ chối quyền "Luôn cho phép", chỉ cấp "Khi dùng app" | App vẫn cho phép Online nhưng hiển thị thanh cảnh báo màu vàng ở đầu màn hình |
| 4 | Chạy nền khi khóa màn hình 10 phút | Bật Online, khóa màn hình điện thoại 10 phút | Server/mockAdapter liên tục nhận các lô tọa độ đều đặn mỗi 15 giây |
| 5 | Chuyển sang Google Maps khi đang giao | Nhận đơn hàng (chuyển sang `on_delivery`), mở Google Maps dẫn đường | Thông báo đổi sang "Eatzy Driver đang giao đơn", tọa độ gửi dày hơn (mỗi 5s / 10m) |
| 6 | Mất mạng & Chế độ máy bay 2 phút | Bật Chế độ máy bay 2 phút khi đang di chuyển, sau đó tắt chế độ máy bay | Tọa độ lưu vào hàng đợi MMKV, khi có mạng tự động flush bù, không mất điểm, không crash |
| 7 | Tắt Online / Đăng xuất | Bấm "Nghỉ ngơi" hoặc "Đăng xuất" | Dịch vụ nền dừng ngay tức khắc, chỉ báo xanh/thông báo hệ thống biến mất |
| 8 | Hết hạn Refresh Token ở nền | Giả lập token bị hủy trên server trong khi app chạy nền | Task nền dừng an toàn, không retry vô hạn, mở app hiện thông báo yêu cầu đăng nhập lại |
| 9 | Kiểm tra nhật ký hệ thống | Theo dõi console logs | Tuyệt đối không xuất hiện tọa độ GPS thô trong log console |
