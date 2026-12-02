# HƯỚNG DẪN CHỌN STACK & ĐỐI CHIẾU CÔNG NGHỆ: TỪ TƯ DUY WEB SANG REACT NATIVE EXPO

Tài liệu này tổng hợp quá trình nhóm nghiên cứu, đối chiếu các công nghệ quen thuộc trong lập trình Web (Next.js / React) sang các giải pháp tương ứng trên React Native (Expo) để xây dựng hệ sinh thái **Eatzy Mobile** (`eatzy_mobile`).

---

## 1. TỔNG QUAN DỰ ÁN & MỤC TIÊU NGHIÊN CỨU

### 1.1. Bối cảnh
Do nhóm phát triển trước giờ chủ yếu làm việc với hệ sinh thái Web (Next.js App Router, Tailwind CSS, Turborepo) và mới bắt đầu xây dựng ứng dụng di động, tài liệu này đóng vai trò bản đồ đối chiếu công nghệ cho dự án `eatzy_mobile` với các mục tiêu:
- Xây dựng hệ sinh thái ứng dụng di động chuẩn **React Native Expo (SDK 52)**.
- Áp dụng mô hình **Monorepo (Turborepo + pnpm)** quen thuộc để quản lý chung 4 ứng dụng và các thư viện lõi.
- Tổ chức **4 ứng dụng di động độc lập**:
  1. `customer`: Ứng dụng dành cho khách hàng đặt món.
  2. `driver`: Ứng dụng dành cho đối tác tài xế giao đồ ăn.
  3. `restaurant`: Ứng dụng dành cho đối tác nhà hàng quản lý đơn bếp.
  4. `super-admin`: Ứng dụng dành cho ban quản trị điều hành và giám sát nền tảng.
- Tái sử dụng tối đa logic, domain types, entity models, validation schemas, mock data state machine và state management giữa cả 4 ứng dụng.
- Thiết kế giao diện mang phong cách thẩm mỹ cao cấp đặc trưng của Eatzy: **Editorial / Magazine Luxury**, tối ưu trải nghiệm chạm và cử chỉ di động.

---

## 2. BẢNG ĐỐI CHIẾU CÔNG NGHỆ QUEN THUỘC (WEB vs. MOBILE)

| Thành phần | Công nghệ Web quen thuộc | Giải pháp tương ứng trên Eatzy Mobile | Quyết định & Lý do kỹ thuật |
| :--- | :--- | :--- | :--- |
| **Framework nền tảng** | Next.js 14 (React 18 + Node.js) | React Native 0.76 + Expo SDK 52 | Tận dụng Expo Managed/Prebuild Workflow để dễ dàng build cho cả iOS & Android, cấu hình linh hoạt. |
| **Monorepo & Bundler** | Turborepo + pnpm + Turbopack | Turborepo + pnpm + Metro Bundler | Cấu hình Metro đa dự án để nhận diện được các package dùng chung trong `packages/`. |
| **Routing Architecture** | **Next.js App Router** (`app/`, `(public)`, `(protected)`) | **Expo Router** (`expo-router/entry`, `app/`, `(public)`, `(protected)`) | Cách tổ chức file-based routing tương đương Next.js App Router: hỗ trợ route groups, deep linking, typed routes và layouts lồng nhau. |
| **Styling & CSS** | **Tailwind CSS** (v3.4) + PostCSS | **NativeWind v4** (Tailwind CSS v3.4 + `react-native-css-interop`) | Cho phép viết `className="..."` quen thuộc như khi làm web, không dùng wrapper `tw` runtime. Sử dụng chung preset màu sắc Eatzy (#78C841, #84CC16, #0B0C0E), bo góc capsule và tokens đồng bộ. |
| **Icons** | `lucide-react` (Web SVG) | `lucide-react-native` + `react-native-svg` | Giữ nguyên hệ thống tên icon và prop (`size`, `color`, `strokeWidth`) quen thuộc của Lucide. |
| **Offline & Caching** | Service Worker (`sw.ts`, `manifest.json`) | Native App Shell & Persistent Cache | Trên ứng dụng di động thuần, cơ chế Service Worker không cần thiết vì ứng dụng đã được cài đặt trực tiếp trên hệ điều hành. |
| **Lưu trữ cục bộ** | `window.localStorage` | `MMKV` / `mobileStorage` Adapter | Xây dựng adapter trung gian để Zustand store chạy đồng bộ, mượt mà trên mobile mà không phụ thuộc vào `window`. |
| **Phân vai trò Mock** | Dựa vào port trình duyệt (`window.location.port`) | `mockAdapter.ts` với `setAppRole()` Module State | Trên mobile không dùng `window.location.port`, mỗi app con tự đăng ký vai trò của mình (`setAppRole("customer" | "driver" | "restaurant" | "superAdmin")`). |

---

## 3. KIẾN TRÚC ROUTING: EXPO ROUTER (TƯƠNG ĐƯƠNG NEXT.JS APP ROUTER)

Mỗi ứng dụng con trong `apps/` sử dụng **Expo Router** với thư mục `app/` tương đương cách tổ chức `src/app/` quen thuộc khi làm Next.js:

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

Thay vì viết toàn bộ mã nguồn vào một file màn hình dài hàng trăm dòng, mỗi ứng dụng được tổ chức theo mô hình **Feature-Driven Architecture** chuẩn chỉnh:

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
