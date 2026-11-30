# Eatzy Mobile Monorepo 📱🍽️

Eatzy Mobile là hệ sinh thái ứng dụng di động React Native (Expo SDK 52+, New Architecture) của nền tảng giao đồ ăn Eatzy, được xây dựng theo mô hình Monorepo hiệu năng cao bằng **Turborepo** và **pnpm**, ánh xạ 1:1 từ kiến trúc của `eatzy_frontend`.

---

## 🚀 CÁC ỨNG DỤNG TRONG MONOREPO (`apps/`)

Mỗi ứng dụng có cổng phát triển Metro server độc lập để có thể khởi chạy riêng lẻ hoặc song song mà không bị trùng cổng:

| App | Cổng Dev Metro | Lệnh khởi chạy | Mô tả |
| :--- | :--- | :--- | :--- |
| **`customer`** | `8081` | `pnpm dev:customer` | Cổng Thực Khách: Tìm quán, duyệt menu, giỏ hàng, đặt món, theo dõi tài xế |
| **`driver`** | `8082` | `pnpm dev:driver` | Cổng Tài Xế: Bật/tắt Online, radar nhận đơn, điều hướng bản đồ, ví tài xế |
| **`restaurant`** | `8083` | `pnpm dev:restaurant` | Cổng Nhà Hàng & Bếp (KDS 3 tab, quản lý menu, công tắc mở quán) |
| **`super-admin`**| `8084` | `pnpm dev:admin` | Cổng Quản Trị rút gọn: Giám sát KPI, duyệt quán/tài xế, cấu hình hệ thống |

---

## 📦 HỆ THỐNG 17 PACKAGES CHIA SẺ (`packages/`)

Toàn bộ 17 packages tuân thủ TypeScript Strict Mode và độc lập kiểm tra kiểu qua lệnh `pnpm check-types`:

1. **`@repo/types`**: Toàn bộ DTOs, domain types, auth, order, driver, restaurant.
2. **`@repo/models`**: Domain models (Restaurant, v.v.).
3. **`@repo/mock`**: Cơ sở dữ liệu in-memory `mockDb` + 13 file mock data không phụ thuộc DOM.
4. **`@repo/validation`**: Bộ schema Zod hoàn chỉnh cho tất cả biểu mẫu (Login, Register, Address, Checkout, Dish...).
5. **`@repo/mappers`**: Mapper định dạng trạng thái đơn hàng (`ORDER_STATUS_MAP`), phương thức thanh toán.
6. **`@repo/utils`**: Tiện ích `formatVnd` (an toàn với Hermes), `calculateDistanceKm` (Haversine), `debounce`, `truncate`.
7. **`@repo/config`**: Schema Zod cho biến môi trường `EXPO_PUBLIC_*`, hằng số WebSocket (`WS_CONFIG`), Mapbox, tọa độ Việt Nam, metadata cổng/role của các app.
8. **`@repo/store`**: Zustand stores (`useAuthStore`, `useCartStore`) với MMKV storage adapter và cơ chế `partialize` bảo mật.
9. **`@repo/api`**: Axios instance trực tiếp, hàng đợi giải quyết Token Refresh (401 queue) qua SecureStore, Dual-Mode Mock Adapter.
10. **`@repo/socket`**: STOMP client qua WebSocket thuần, quản lý vòng đời theo `AppState` (tự động reconnect khi mở lại app), các hooks `useOrderChat`, `useDriverLocationUpdate`, `useOrderNotifications`.
11. **`@repo/lib`**: `QueryProvider` tích hợp `focusManager` của TanStack Query với React Native `AppState`, `currency.ts`, `time.ts`.
12. **`@repo/hooks`**: Hooks tiện ích mobile (`useUserLocation`, `useInfiniteScroll`, `useMobileExitGuard`).
13. **`@repo/ui`**: Design System với NativeWind v4, toàn bộ icon từ `lucide-react-native`, `motion.ts` (Moti & Reanimated), bộ đôi `Glass` & `GlassTarget` (Glassmorphism đa nền tảng qua `expo-blur`), `ImageWithFallback` (`expo-image` với cache đĩa, blurhash, fallback đa chế độ), Button recipe, SwipeToConfirm.
14. **`@repo/fonts`**: Font mapping cho bộ font Antonio 7 weights đã vá tiếng Việt và ký hiệu ₫ qua `expo-font`.
15. **`@repo/middleware`**: Module thuần TypeScript kiểm soát quyền truy cập route (`canAccessRoute`, `getDefaultRouteForRole`, `isPublicRoute`).
16. **`@repo/typescript-config`**: Cấu hình TypeScript chia sẻ (`base.json`, `react-native.json`, `expo.json`, `react-library.json`).
17. **`@repo/eslint-config`**: Cấu hình ESLint cho React Native và monorepo.

---

## 🛠️ HƯỚNG DẪN CÀI ĐẶT & SỬ DỤNG

### 1. Cài đặt phụ thuộc
```bash
pnpm install
```

### 2. Thiết lập biến môi trường
Tạo tệp `.env` dựa trên `.env.example`:
```bash
cp .env.example .env
```

### 3. Kiểm tra tính toàn vẹn kiểu dữ liệu (Strict Type Check)
Chạy kiểm tra kiểu trên tất cả 21 packages và applications:
```bash
pnpm check-types
```

### 4. Build và cài bản release
Bốn app release giống nhau trên mọi máy, kèm mọi lưu ý: **[docs/BUILD_RELEASE.md](docs/BUILD_RELEASE.md)**
```bash
pnpm release:android all
```

### 5. Khởi chạy ứng dụng lúc phát triển
Chạy ứng dụng mong muốn theo cổng Metro riêng biệt:
```bash
# Cổng Khách hàng (Port 8081)
pnpm dev:customer

# Cổng Tài xế (Port 8082)
pnpm dev:driver

# Cổng Nhà hàng (Port 8083)
pnpm dev:restaurant

# Cổng Quản trị (Port 8084)
pnpm dev:admin
```

---

## 🔄 CHẾ ĐỘ DUAL-MODE MOCK
Mặc định trong môi trường phát triển di động, ứng dụng có thể chạy độc lập với cơ sở dữ liệu `mockDb` trong `@repo/mock` ngay cả khi backend chưa sẵn sàng:
- **Bật Mock Mode**: Đặt `EXPO_PUBLIC_ENABLE_MOCK=true` trong `.env`.
- **Kết nối Backend thật**: Đặt `EXPO_PUBLIC_ENABLE_MOCK=false` và trỏ `EXPO_PUBLIC_API_URL` đến server backend.

---

## 💾 LƯU TRỮ CỤC BỘ & REACT-NATIVE-MMKV (NATIVE STORAGE)

Gói `@repo/store` sử dụng **`react-native-mmkv` (v4.x)** làm cơ chế lưu trữ đồng bộ (synchronous key/value) cho toàn bộ ứng dụng:
- **Tách biệt Database theo ID**:
  - `eatzy-store`: Dành cho trạng thái ứng dụng toàn cục của Zustand (`useAuthStore`, `useCartStore`).
  - `eatzy-query`: Dành cho bộ nhớ đệm ngoại tuyến (Offline cache) của TanStack Query.
- **Bảo mật tuyệt đối**: 
  - `useAuthStore` áp dụng `partialize` chỉ lưu thông tin người dùng (`user`), tuyệt đối **KHÔNG lưu raw access token** hay refresh token vào MMKV unencrypted.
- **Lưu ý quan trọng về Expo Go**:
  - `react-native-mmkv` là thư viện Native C++ (Nitro Modules), do đó **KHÔNG chạy được trên ứng dụng Expo Go tiêu chuẩn**.
  - **Cơ chế Dev Fallback**: Trong môi trường `__DEV__` (Expo Go / Web), hệ thống tự động kích hoạt `MemoryStorageInstance` an toàn kèm `console.warn` để nhà phát triển vẫn có thể code UI. Trong bản build Release (`Production`), hệ thống sẽ ném ngoại lệ nghiêm ngặt nếu native module chưa được liên kết.
- **Lệnh tạo bản build Native / Dev Client**:
  ```bash
  # 1. Tạo lại thư mục native (ios/android) sạch:
  npx expo prebuild --clean

  # 2. Chạy Dev Client trên Android / iOS:
  pnpm --filter customer android
  pnpm --filter customer ios

  # 3. Hoặc tạo bản build Development qua EAS Build:
  eas build --profile development --platform android
  eas build --profile development --platform ios
  ```
