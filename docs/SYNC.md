# DANH MỤC PACKAGES & ĐỐI CHIẾU CÔNG NGHỆ (EATZY MOBILE)

Vì nhóm trước giờ chủ yếu quen phát triển ứng dụng Web (React / Next.js) và mới tiếp cận phát triển di động, tài liệu này tổng hợp danh mục các package dùng chung trong monorepo `eatzy_mobile` cùng ghi chú về các giải pháp công nghệ Native tương ứng khi chuyển từ tư duy Web sang React Native (Expo).

---

## 1. DANH MỤC CÁC PACKAGE DÙNG CHUNG (`packages/*`)

| Package | Vai trò chính | Lưu ý kỹ thuật khi triển khai trên Mobile (so với tư duy Web) |
| :--- | :--- | :--- |
| **`@repo/types`** | Kiểu dữ liệu TypeScript | Định nghĩa toàn bộ DTOs, Domain models và Backend API responses (thuần TypeScript, dùng giống như trên Web). |
| **`@repo/models`** | Domain models | Chứa các model nghiệp vụ cốt lõi như `restaurant.ts`. |
| **`@repo/mock`** | Cơ sở dữ liệu giả lập | Xây dựng `mockDb` in-memory và dữ liệu mẫu không phụ thuộc vào DOM/trình duyệt để phát triển độc lập khi chưa nối backend. |
| **`@repo/validation`** | Kiểm tra dữ liệu biểu mẫu | Tập trung toàn bộ Zod validation schemas chuẩn strict type (dùng chung được tư duy với React Hook Form + Zod). |
| **`@repo/mappers`** | Chuyển đổi định dạng | Cung cấp `mapOrderStatus`, `mapPaymentMethod` để hiển thị thân thiện trên UI. |
| **`@repo/utils`** | Hàm tiện ích | Bổ sung `formatVnd` an toàn với engine Hermes, `calculateDistanceKm` (Haversine), `debounce`, `truncate`. |
| **`@repo/config`** | Cấu hình & Biến môi trường | Kiểm tra biến `EXPO_PUBLIC_*` bằng Zod, hằng số WebSocket (`WS_CONFIG`), Mapbox styles, tọa độ Việt Nam và metadata cổng/role. |
| **`@repo/store`** | Quản lý trạng thái toàn cục | Thay vì `localStorage` trên trình duyệt, sử dụng Zustand kết hợp synchronous MMKV adapter; giữ nguyên `partialize` để không lưu token thô. |
| **`@repo/api`** | Gọi API HTTP | Dùng Axios trỏ trực tiếp `EXPO_PUBLIC_API_URL`, thêm header `X-Client-Platform: mobile` và tích hợp `expo-secure-store` cho refresh token. |
| **`@repo/socket`** | Kết nối thời gian thực | Thay vì SockJS phụ thuộc trình duyệt, dùng WebSocket thuần (`ws://host/ws/websocket`) với STOMP và lắng nghe `AppState` để tự động kết nối lại. |
| **`@repo/lib`** | Tiện ích lõi & Query | `QueryProvider` tích hợp `focusManager` của TanStack Query với React Native `AppState`. |
| **`@repo/hooks`** | Custom Hooks di động | Viết `useUserLocation` bằng `expo-location` (thay cho `navigator.geolocation` trên web) và thêm `useMobileExitGuard`. |
| **`@repo/ui`** | Design System di động | Thay vì Tailwind CSS trên DOM, dùng NativeWind v4; dùng `lucide-react-native` cho icon và `react-native-reanimated` cho animation. |
| **`@repo/fonts`** | Hệ thống Font chữ | Nạp bộ font Antonio 7 weights qua `expo-font` (tương ứng `next/font` trên web). |
| **`@repo/middleware`** | Kiểm soát quyền truy cập | Thay vì Edge Middleware của framework web, viết thành các hàm thuần TypeScript (`canAccessRoute`, `getDefaultRouteForRole`). |
| **`@repo/typescript-config`** | Cấu hình TypeScript | Cung cấp các preset `base.json`, `expo.json`, `react-native.json` và `react-library.json`. |
| **`@repo/eslint-config`** | Cấu hình ESLint | Bộ quy tắc ESLint tương thích React Native và Expo. |

---

## 2. ĐỊNH HƯỚNG BẢO TRÌ & MỞ RỘNG

1. **Quản lý hợp đồng API**:
   - Mọi thay đổi DTO từ Backend microservices được cập nhật tập trung tại `@repo/types` để cả 4 ứng dụng (`customer`, `driver`, `restaurant`, `super-admin`) đồng bộ kiểm tra kiểu qua `pnpm check-types`.
2. **Tự động hóa dài hạn**:
   - Có thể kết hợp `openapi-typescript` để sinh tự động các kiểu dữ liệu từ OpenAPI/Swagger của backend.
