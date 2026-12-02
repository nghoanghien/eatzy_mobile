# EATZY MOBILE — PROJECT ARCHITECTURE SPECIFICATION
> **Phiên bản**: 2.0 (Mobile Monorepo)  
> **Nền tảng**: React Native + Expo (New Architecture / Hermes)  
> **Cấu trúc quản lý**: Turborepo + pnpm (Hoisted node-linker)  

---

## 1. TỔNG QUAN DỰ ÁN & MỤC TIÊU
Eatzy Mobile là hệ sinh thái ứng dụng di động độc lập cho nền tảng giao đồ ăn Eatzy, xây dựng trên React Native và Expo (New Architecture / Hermes). Vì nhóm phát triển trước giờ chủ yếu quen làm việc với hệ sinh thái Web (React / Next.js), tài liệu này chuẩn hóa kiến trúc Feature-First Slice, hợp đồng dữ liệu backend, Design System và bảng đối chiếu các công nghệ tương đương giữa Web và Mobile để cả nhóm dễ tiếp cận và triển khai đồng bộ.

### Nguyên tắc cốt lõi:
1. **Kiến trúc đồng nhất**: Tổ chức monorepo gồm `apps/*` và các `packages/*` dùng chung, độc lập vòng đời và chu kỳ phát hành.
2. **Type-Safety 100%**: Áp dụng TypeScript Strict Mode trên toàn bộ 21 packages và applications.
3. **Mô hình 4 tầng State Management**:
   - Tầng 1 (Server State): TanStack Query v5 + AppState focusManager + NetInfo onlineManager.
   - Tầng 2 (Global State): Zustand + MMKV storage adapter (`partialize` chỉ lưu thông tin profile).
   - Tầng 3 (Local UI State): React Hook Form + Zod / UI State nội bộ.
   - Tầng 4 (URL / Route State): Expo Router v4 params & deep linking.
4. **Bảo mật phân tầng di động**:
   - Access Token: Lưu độc quyền trong RAM (biến module nhớ).
   - Refresh Token: Lưu trong phần cứng an toàn thiết bị (`expo-secure-store` Keychain/Keystore) gửi qua header/body kèm `X-Client-Platform: mobile`.
5. **Realtime chuẩn di động**: STOMP over native WebSocket (không phụ thuộc DOM của SockJS).

---

## 2. BẢNG ĐỐI CHIẾU CÔNG NGHỆ THAM KHẢO (WEB → MOBILE)

Nhằm giúp nhóm (vốn quen hệ sinh thái Web React/Next.js) nhanh chóng nắm bắt công cụ tương đương trên React Native:

| Hạng mục | Công nghệ Web quen thuộc | Giải pháp tương ứng trên Mobile (`eatzy_mobile`) | Ghi chú kiến trúc |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js 14 (App Router) | Expo SDK 52+ / React Native 0.76+ | New Architecture, Hermes Engine |
| **Routing** | Next App Router (`(public)`, `(protected)`) | Expo Router v4 | Giữ nguyên Route Groups & dynamic `[id]` |
| **Styling** | Tailwind CSS 3.4 + PostCSS | NativeWind v4 (Tailwind 3.4) | Dùng chung Preset token màu & bo góc |
| **Animation** | `framer-motion` | `react-native-reanimated` | UI Thread 60-120fps, facade qua `motion.ts` |
| **Cử chỉ** | DOM Mouse / Touch | `react-native-gesture-handler` | SwipeToConfirm chạy native mượt mà |
| **Icons** | `lucide-react` | `lucide-react-native` + `react-native-svg` | 100% cùng bộ icon, không hardcode SVG |
| **Typography** | `next/font/local` | `expo-font` | Nạp font Antonio đủ 7 weight |
| **Image Loading** | `next/image` | `expo-image` | Disk cache, blurhash placeholder |
| **Danh sách dài** | DOM + Scroll | `@shopify/flash-list` | Tái sử dụng ô, tối ưu bộ nhớ |
| **Server State** | `@tanstack/react-query` v5 | `@tanstack/react-query` v5 | Tích hợp AppState focus & NetInfo |
| **Client State** | Zustand (`localStorage`) | Zustand (`MMKV`) | Synchronous storage, không bị nháy render |
| **HTTP Client** | Axios (proxy `/api/proxy`) | Axios (Direct `EXPO_PUBLIC_API_URL`) | Headers: `X-Client-Platform: mobile` |
| **Realtime** | STOMP + SockJS | `@stomp/stompjs` + Native WebSocket | URL native: `ws://host/ws/websocket` |
| **Bản đồ** | Mapbox GL JS | `@rnmapbox/maps` | Dùng Dev Client & EAS |
| **Form & Valid** | React Hook Form + Zod | React Hook Form + Zod | 100% dùng chung Zod schema |
| **Notifications** | Web Push / ServiceWorker | `expo-notifications` (FCM / APNs) | Kênh thông báo độ ưu tiên cao |

---

## 3. BẢN ĐỒ 17 PACKAGES (@repo/*)

Tất cả 17 package đều được cấu hình standalone type-check với `"scripts": { "check-types": "tsc --noEmit" }`:

1. **`@repo/types`**: Chứa toàn bộ 20 file type DTO, domain entities, order-api, driver, restaurant, wallet.
2. **`@repo/models`**: Domain models (Restaurant, v.v.).
3. **`@repo/mock`**: Cơ sở dữ liệu in-memory `mockDb` + 13 file data mock, không chứa phụ thuộc browser DOM.
4. **`@repo/validation`**: Bộ schema Zod hoàn chỉnh cho Auth, Address, Checkout, Dish, Driver Profile, v.v.
5. **`@repo/mappers`**: Mapper định dạng trạng thái đơn hàng (`ORDER_STATUS_MAP`), phương thức thanh toán (`PAYMENT_METHOD_MAP`).
6. **`@repo/utils`**: Tiện ích `formatVnd` (tránh lỗi Hermes Intl), `calculateDistanceKm` (Haversine), `debounce`, `truncate`.
7. **`@repo/config`**: Schema Zod cho biến môi trường `EXPO_PUBLIC_*`, hằng số WebSocket (`WS_CONFIG`), Mapbox, tọa độ các thành phố Việt Nam, metadata cổng/role của các app.
8. **`@repo/store`**: Store toàn cục Zustand (`useAuthStore`, `useCartStore`) với MMKV adapter và nguyên tắc chỉ persist `user`, không lưu raw token unencrypted.
9. **`@repo/api`**: Instance Axios trực tiếp, hàng đợi giải quyết Token Refresh (401 queue) qua SecureStore, Dual-Mode Mock Adapter chuyển mạch mượt mà khi backend offline.
10. **`@repo/socket`**: STOMP client qua WebSocket thuần, quản lý vòng đời theo `AppState` (tự động kết nối lại khi mở lại app), các hook nghiệp vụ `useOrderChat`, `useDriverLocationUpdate`, `useOrderNotifications`.
11. **`@repo/lib`**: `QueryProvider` tích hợp `focusManager` của React Native, form utilities, `currency.ts`, `time.ts`.
12. **`@repo/hooks`**: Hooks tiện ích mobile (`useUserLocation`, `useInfiniteScroll`, `useMobileExitGuard`).
13. **`@repo/ui`**: Hệ thống Design System chuẩn di động với NativeWind v4, toàn bộ icon từ `lucide-react-native`, `motion.ts` (Reanimated facade), primitives Button, SwipeToConfirm, theme dark/lime.
14. **`@repo/fonts`**: Font mapping cho gia đình Antonio (7 weights: Thin đến Bold).
15. **`@repo/middleware`**: Module thuần TypeScript kiểm soát quyền route theo vai trò (`canAccessRoute`, `getDefaultRouteForRole`, `isPublicRoute`).
16. **`@repo/typescript-config`**: `base.json`, `react-native.json`, `expo.json`, `react-library.json`.
17. **`@repo/eslint-config`**: Cấu hình ESLint cho React Native và monorepo.

---

## 4. CÁC ỨNG DỤNG TRONG MONOREPO (APPS)

Mỗi ứng dụng sở hữu một cổng Metro server riêng để có thể chạy dev độc lập hoặc song song:

| Ứng dụng | Đường dẫn | Metro Port | Bundle Identifier | Vai trò chính |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `apps/customer` | **8081** | `com.eatzy.customer` | Cổng Thực Khách (Khám phá quán, giỏ hàng, đặt món, theo dõi tài xế) |
| **Driver** | `apps/driver` | **8082** | `com.eatzy.driver` | Cổng Tài Xế (Bật/tắt Online, radar nhận đơn, bản đồ dẫn đường, ví tài xế) |
| **Restaurant** | `apps/restaurant` | **8083** | `com.eatzy.restaurant` | Cổng Quán Ăn (KDS 3 tab: Chờ xử lý, Đang nấu, Sẵn sàng; Menu; Doanh thu) |
| **Super Admin** | `apps/super-admin` | **8084** | `com.eatzy.admin` | Cổng Quản Trị rút gọn (Duyệt quán, tài xế, xem KPI vận hành) |

### Cấu trúc thư mục chuẩn trong từng App (Feature-First Slice):
```
apps/<app>/
├── app/                  # Expo Router (Controller mỏng)
│   ├── _layout.tsx       # Providers (Query, Theme, Notification, Loading)
│   ├── index.tsx         # Gateway điều hướng theo Auth State
│   ├── (public)/         # Luồng chưa đăng nhập (login, register, forgot-password)
│   │   ├── _layout.tsx
│   │   └── login.tsx
│   └── (protected)/      # Luồng đã đăng nhập (được bảo vệ bởi Auth Guard)
│       ├── _layout.tsx
│       └── home.tsx (hoặc orders.tsx, dashboard.tsx)
├── src/
│   └── features/         # Các module nghiệp vụ tự đóng gói
│       └── <feature>/
│           ├── components/   # UI components của riêng feature
│           ├── hooks/        # React Query hooks & nghiệp vụ
│           ├── data/         # Mock data hoặc hằng số riêng
│           └── index.ts      # Public export
├── package.json
├── app.json
├── metro.config.js
├── babel.config.js
└── tailwind.config.js
```
