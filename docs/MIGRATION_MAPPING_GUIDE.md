# HƯỚNG DẪN ÁNH XẠ KIẾN TRÚC & CÔNG NGHỆ: EATZY WEB SANG REACT NATIVE EXPO

Tài liệu này trình bày chi tiết toàn bộ quá trình ánh xạ, chuyển đổi kiến trúc, quyết định công nghệ và hiện thực hóa hệ sinh thái **Eatzy Mobile** (`eatzy_mobile`) từ dự án web Next.js (`eatzy_frontend`).

---

## 1. TỔNG QUAN DỰ ÁN & MỤC TIÊU ÁNH XẠ

### 1.1. Bối cảnh
Dự án gốc `eatzy_frontend` được xây dựng bằng **Next.js 14 (App Router)** với kiến trúc monorepo Turborepo, phục vụ 5 đối tượng người dùng trên nền tảng Web. Mục tiêu của dự án `eatzy_mobile` là:
- Xây dựng hệ sinh thái ứng dụng di động chuẩn **React Native Expo (SDK 52)**.
- Giữ nguyên kiến trúc **Monorepo (Turborepo + pnpm)** tương tự như `eatzy_frontend`.
- Ánh xạ sang **4 ứng dụng di động độc lập** (loại bỏ app `admin` theo yêu cầu):
  1. `customer`: Ứng dụng dành cho khách hàng đặt món.
  2. `driver`: Ứng dụng dành cho đối tác tài xế giao đồ ăn.
  3. `restaurant`: Ứng dụng dành cho đối tác nhà hàng quản lý đơn bếp.
  4. `super-admin`: Ứng dụng dành cho ban quản trị điều hành và giám sát nền tảng.
- Tái sử dụng tối đa logic, domain types, entity models, validation schemas, mock data state machine và state management.
- Thiết kế giao diện mang phong cách thẩm mỹ cao cấp đặc trưng của Eatzy: **Editorial / Magazine Luxury**, tối ưu trải nghiệm chạm và cử chỉ di động.

---

## 2. BẢNG SO SÁNH & QUYẾT ĐỊNH CÔNG NGHỆ (WEB vs. MOBILE)

| Thành phần | Eatzy Web (`eatzy_frontend`) | Eatzy Mobile (`eatzy_mobile`) | Quyết định & Lý do kỹ thuật |
| :--- | :--- | :--- | :--- |
| **Framework nền tảng** | Next.js 14 (React 18 + Node.js) | React Native 0.76 + Expo SDK 52 | Tận dụng Expo Managed Workflow để dễ dàng build cho cả iOS & Android, cấu hình linh hoạt. |
| **Monorepo & Bundler** | Turborepo + pnpm + Turbopack | Turborepo + pnpm + Metro Bundler | Cấu hình Metro đa dự án để nhận diện được các package dùng chung trong `packages/`. |
| **Routing Architecture** | **Next.js App Router** (`app/`, `(public)`, `(protected)`) | **Expo Router** (`expo-router/entry`, `app/`, `(public)`, `(protected)`) | Ánh xạ 1:1 chuẩn xác với Next.js App Router: định tuyến theo cấu trúc thư mục file-based, hỗ trợ deep linking, typed routes và layouts lồng nhau. |
| **Styling & CSS** | **Tailwind CSS** (v3.4) + PostCSS | **NativeWind v4** (Tailwind CSS v3.4 + `react-native-css-interop`) | Trải nghiệm viết `className="..."` chuẩn xác 100% như trên Next.js web, không dùng wrapper `tw` runtime. Sử dụng chung preset màu sắc Eatzy (#78C841, #84CC16, #0B0C0E), bo góc capsule và tokens đồng bộ. |
| **Icons** | `lucide-react` (Web SVG) | `react-native-svg` Icons Suite | Viết bộ Icon Vector chuẩn native sử dụng `react-native-svg`, giữ nguyên 100% tên component và prop (`size`, `color`, `strokeWidth`) như Lucide. |
| **PWA & Offline** | Service Worker (`sw.ts`, `manifest.json`) | Native App Shell & Persistent Cache | Trên ứng dụng di động thuần, cơ chế Service Worker không cần thiết vì ứng dụng đã được cài đặt trực tiếp trên hệ điều hành. |
| **Lưu trữ cục bộ** | `window.localStorage` | `mobileStorage` Adapter (hỗ trợ AsyncStorage / In-memory) | Xây dựng adapter trung gian để Zustand store chạy mượt mà trên mobile mà không phụ thuộc vào `window`. |
| **Môi trường Mock** | `mockAdapter.ts` dựa vào port (`window.location.port`) | `mockAdapter.ts` với `setAppRole()` Module State | Web dựa vào port 3000, 3001, 3002, 3003 để đoán vai trò. Trên mobile, mỗi app con tự đăng ký vai trò của mình (`setAppRole("customer" | "driver" | "restaurant" | "superAdmin")`). |

---

## 3. KIẾN TRÚC ROUTING: EXPO ROUTER (ÁNH XẠ 1:1 VỚI NEXT.JS APP ROUTER)

Mỗi ứng dụng con trong `apps/` sử dụng **Expo Router** với thư mục `app/` tương đương với `src/app/` trong Next.js:

```text
apps/<app>/app/
├── _layout.tsx           # Root Layout: ThemeProvider, QueryProvider, NotificationProvider, Stack
├── index.tsx             # Index redirect: Kiểm tra isAuthenticated -> Chuyển hướng tới login hoặc home
├── (public)/             # Route group không yêu cầu đăng nhập
│   ├── _layout.tsx       # Stack layout cho màn hình công khai
│   └── login.tsx         # Màn hình đăng nhập (sử dụng Feature Component riêng)
└── (protected)/          # Route group yêu cầu đăng nhập (Auth Guard)
    ├── _layout.tsx       # Layout bảo vệ: Redirect về (public)/login nếu chưa đăng nhập
    └── home.tsx          # Màn hình chính sau đăng nhập (orders.tsx / dashboard.tsx)
```

---

## 4. TỔ CHỨC CẤU TRÚC FEATURES MODULAR (TRÁNH CODE LIỀN KHỐI)

Thay vì viết toàn bộ mã nguồn vào một file màn hình dài hàng trăm dòng, mỗi ứng dụng được tổ chức theo mô hình **Feature-Driven Architecture** chuẩn chỉnh tương tự Eatzy Web:

```text
apps/<app>/src/
├── features/
│   ├── auth/                      # Tính năng xác thực
│   │   ├── components/            # LoginForm, SocialButtons
│   │   ├── hooks/                 # useAuth, useValidation
│   │   └── index.ts
│   ├── <main_feature>/            # Tính năng cốt lõi (home, orders, dashboard, etc.)
│   │   ├── components/            # Các component con chuyên biệt
│   │   ├── hooks/                 # Custom hooks xử lý data & logic
│   │   └── index.ts
│   └── <feature_stubs>/           # Đầy đủ bộ thư mục tính năng chuẩn bị sẵn
├── components/                    # Shared components nội bộ app
├── hooks/                         # Shared hooks nội bộ app
├── services/                      # API services nội bộ app
├── shared/                        # Constants & helpers
└── styles/                        # Custom style overrides
```

### Chi tiết các app:
1. **`apps/customer`**:
   - `features/auth/`: `CustomerLoginForm.tsx`, `useCustomerAuth.ts`
   - `features/home/`: `HomeHeader.tsx`, `LocationBanner.tsx`, `CategoryScroller.tsx`, `RestaurantSlider.tsx`, `RecommendedList.tsx`, `useHomePage.ts`
   - Stubs chuẩn bị: `booking/`, `cart/`, `checkout/`, `favorites/`, `location/`, `messages/`, `navigation/`, `orders/`, `payment/`, `profile/`, `restaurant/`, `search/`, `socket/`, `wallet/`
2. **`apps/driver`**:
   - `features/auth/`: `DriverLoginForm.tsx`, `useDriverAuth.ts`
   - `features/online/`: `OnlineToggle.tsx`, `RadarSearching.tsx`
   - `features/orders/`: `OfferAlertModal.tsx` (15s countdown), `ActiveOrderCard.tsx`, `useDriverOrders.ts`
   - `features/map/`: `DriverMapSimulation.tsx`
   - Stubs chuẩn bị: `booking/`, `history/`, `layout/`, `messages/`, `onboarding/`, `payment/`, `profile/`, `socket/`, `wallet/`
3. **`apps/restaurant`**:
   - `features/auth/`: `RestaurantLoginForm.tsx`, `useRestaurantAuth.ts`
   - `features/store/`: `StoreStatusToggle.tsx` (xác nhận quẹt mở/đóng quán), `StoreSummaryBanner.tsx`
   - `features/orders/`: `OrderTabs.tsx` (Pending, In Progress, Waiting Driver), `OrderCard.tsx`, `OrderDetailModal.tsx`, `useRestaurantOrders.ts`
   - Stubs chuẩn bị: `booking/`, `history/`, `menu/`, `payment/`, `profile/`, `reports/`, `wallet/`
4. **`apps/super-admin`**:
   - `features/auth/`: `SuperAdminLoginForm.tsx`, `useSuperAdminAuth.ts`
   - `features/dashboard/`: `KpiMetricsGrid.tsx` (4 KPI cards), `RevenueAnalyticsCard.tsx` (weekly chart bars), `RecentOrdersTable.tsx`, `TopRestaurantsList.tsx`, `useSuperAdminDashboard.ts`
   - Stubs chuẩn bị: `customers/`, `drivers/`, `finance/`, `promotions/`, `restaurants/`, `system-config/`

---

## 5. HỆ THỐNG GIAO DIỆN & NATIVEWIND V4 TRONG REACT NATIVE (`@repo/ui` & `apps/*`)

Hệ thống giao diện sử dụng **NativeWind v4** (dựa trên `react-native-css-interop` và Tailwind CSS v3.4):
- **Cấu hình Shared Preset (`packages/ui/tailwind.preset.js`)**: Tập trung định nghĩa toàn bộ Design Tokens Eatzy:
  - `primary`: `#78C841` (xanh lá Eatzy)
  - `secondary`: `#B4E50D` (xanh cốm tươi)
  - `eatzy-lime`: `#84CC16`
  - `dark`: `#0B0C0E` (nền tối sang trọng)
  - `dark-surface`: `#14171D`
  - `dark-card`: `#1C2029`
  - `dark-border`: `#2A303D`
  - `borderRadius`: `capsule` (9999px), `2xl` (16px), `3xl` (24px), `4xl` (32px)
- **Tích hợp Monorepo**:
  - `metro.config.js`: Được bọc bởi `withNativeWind(config, { input: "./global.css" })`.
  - `babel.config.js`: Khai báo preset `["babel-preset-expo", { jsxImportSource: "nativewind" }]` và `"nativewind/babel"`.
  - `global.css`: Khai báo các chỉ thị `@tailwind base; @tailwind components; @tailwind utilities;`.
  - `nativewind-env.d.ts`: Khai báo `/// <reference types="nativewind/types" />` giúp TypeScript nhận diện thuộc tính `className` trên tất cả component React Native.
- **Trải nghiệm lập trình chuẩn Next.js**: Sử dụng trực tiếp `className="..."` và hàm hỗ trợ gộp class `cn(...)` từ `@repo/ui` mà không cần runtime wrapper `tw` hay phụ thuộc `twrnc`.
- **Feedback & Shimmers**: 12+ component shimmer và skeleton (`RestaurantCardShimmer`, `OrderCardShimmer`, `OrderDetailDrawerShimmer`, `CartOverlayShimmer`, `ProfileShimmer`, `TextShimmer`, `DotsLoader`, `LoadingOverlay`, `StatusBadge`).
- **Form Controls**: `InputField`, `FloatingLabelInput`, `NumberInput`, `CustomSelect`, `AddressFields` (hỗ trợ 63 tỉnh thành Việt Nam qua `vietnamAdministrative`).
- **Headers & Navigation**: `ModernHeader`, `ModalHeader`, `LiquidGlassNavigation`.
- **Primitives**: `Button` (với 7 biến thể: primary, secondary, warning, danger, outline, ghost, glass), `SwipeToConfirm` (cử chỉ trượt xác nhận mượt mà).
- **Providers**: `ThemeProvider`, `NotificationProvider`, `LoadingProvider`, `SwipeConfirmationProvider`.

---

## 6. KIỂM THỬ & ĐỘ TOÀN VẸN MÃ NGUỒN

Tất cả các gói (`packages/`) và ứng dụng (`apps/`) đều đạt **0 lỗi TypeScript** khi chạy kiểm tra toàn monorepo:
```bash
pnpm run check-types
# turbo run check-types: 6 successful, 6 total (100% PASS)
```
