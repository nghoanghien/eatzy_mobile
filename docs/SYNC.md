# SYNC TRACKING & CODE PROVENANCE (EATZY MOBILE)

Tài liệu này theo dõi nguồn gốc mã nguồn giữa `eatzy_frontend` (Repo nguồn Web) và `eatzy_mobile` (Repo đích Mobile), bao gồm các tệp/gói được mang sang nguyên vẹn, các phần đã được cải tiến chuẩn Native, và chiến lược giữ đồng bộ về lâu dài.

---

## 1. PHÂN LOẠI MỨC ĐỘ ĐỒNG BỘ THEO PACKAGE

| Package | Trạng thái đồng bộ | Tệp nguồn trong `eatzy_frontend` | Các điều chỉnh đặc thù khi lên Mobile |
| :--- | :--- | :--- | :--- |
| **`@repo/types`** | Copy 1:1 | `packages/types/src/*` | Giữ nguyên 100% 20 tệp type (DTOs, Domain models, Backend responses). |
| **`@repo/models`** | Copy 1:1 | `packages/models/src/*` | Giữ nguyên model `restaurant.ts`. |
| **`@repo/mock`** | Copy & Tối ưu | `packages/mock/src/*` | Loại bỏ hoàn toàn các phụ thuộc DOM/trình duyệt; giữ `mockDb` và 13 file data mock. |
| **`@repo/validation`** | Nâng cấp mới | `packages/lib/src/auth/*` | Gom toàn bộ Zod validation schemas về một package độc lập chuẩn strict type. |
| **`@repo/mappers`** | Viết mới | N/A (web để trống) | Bổ sung `mapOrderStatus`, `mapPaymentMethod`. |
| **`@repo/utils`** | Viết mới | N/A (web để trống) | Bổ sung `formatVnd` an toàn với Hermes, `calculateDistanceKm` (Haversine), `debounce`, `truncate`. |
| **`@repo/config`** | Viết mới | N/A (web để trống) | Xây dựng Zod validation cho `EXPO_PUBLIC_*`, hằng số WebSocket (`WS_CONFIG`), Mapbox styles, tọa độ Việt Nam, metadata cổng/role của các app. |
| **`@repo/store`** | Nâng cấp Native | `packages/store/src/*` | Chuyển `localStorage` sang synchronous MMKV adapter; giữ nguyên `partialize` bảo vệ token. |
| **`@repo/api`** | Nâng cấp Native | `packages/api/src/*` | Đổi `baseURL` sang `EXPO_PUBLIC_API_URL` trực tiếp; gỡ `withCredentials`; thêm header `X-Client-Platform: mobile`; tích hợp SecureStore refresh token handler. |
| **`@repo/socket`** | Tái cấu trúc Native | `packages/socket/src/*` | Bỏ phụ thuộc DOM của SockJS; chuyển sang WebSocket thuần (`ws://host/ws/websocket`); tích hợp `AppState` listener để tự động reconnect khi mở lại app. |
| **`@repo/lib`** | Nâng cấp Native | `packages/lib/src/*` | `QueryProvider` tích hợp `focusManager` của TanStack Query với React Native `AppState`. |
| **`@repo/hooks`** | Viết lại Native | `packages/hooks/src/*` | Viết lại `useUserLocation` không dùng `navigator.geolocation`; thêm `useMobileExitGuard`. |
| **`@repo/ui`** | Port sang Native | `packages/ui/src/*` | Chuyển styling sang NativeWind v4; thay thế toàn bộ SVG thủ công bằng `lucide-react-native`; tạo facade `motion.ts` dựa trên Reanimated. |
| **`@repo/fonts`** | Port sang Native | `packages/fonts/*` | Nạp font Antonio 7 weights qua `expo-font`. |
| **`@repo/middleware`** | Tái cấu trúc Native | N/A | Chuyển logic phân quyền từ Next.js Edge Middleware sang hàm thuần TypeScript (`canAccessRoute`, `getDefaultRouteForRole`). |
| **`@repo/typescript-config`** | Mở rộng | `packages/typescript-config/*` | Bổ sung `expo.json` và `react-native.json`, loại bỏ `nextjs.json`. |
| **`@repo/eslint-config`** | Mở rộng | `packages/eslint-config/*` | Cấu hình ESLint tương thích React Native và Expo. |

---

## 2. CHIẾN LƯỢC ĐỒNG BỘ TRONG TƯƠNG LAI

1. **Giai đoạn 1 (Hiện tại - Snapshot độc lập)**:
   - Các gói dữ liệu chung (`@repo/types`, `@repo/mock`) được port nguyên vẹn.
   - Khi backend thay đổi API DTO, cập nhật thủ công vào `@repo/types` của cả hai repo.
2. **Giai đoạn 2 (Dài hạn - Single Source of Truth)**:
   - Nếu Backend microservices cung cấp OpenAPI/Swagger JSON: Tự động sinh `types` cho cả hai repo bằng công cụ `openapi-typescript`.
   - Hoặc tách `@eatzy/types` và `@eatzy/validation` thành package npm nội bộ (GitHub Packages).
