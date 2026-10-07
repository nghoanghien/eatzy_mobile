# BÁO CÁO TOÀN DIỆN ĐỐI CHIẾU CÔNG NGHỆ & PACKAGE UI
## (EATZY WEB → REACT NATIVE EATZY MOBILE)

> **Tài liệu tham chiếu:** Kế hoạch chuyển đổi Eatzy Web → React Native (Repo mới độc lập - Phiên bản 2.0)  
> **Repo nguồn:** `eatzy_frontend` (Web Next.js)  
> **Repo đích:** `eatzy_mobile` (React Native Expo Monorepo)  
> **Ngày lập báo cáo:** 28/10/2026 (Cập nhật tiến độ v2.4 ngày 30/10/2026)  
> **Trạng thái:** Đã tích hợp trọn vẹn Bottom Sheet, Sonner Native, Keyboard Controller, FlashList & Background Location

---

## MỤC LỤC
1. [TỔNG QUAN HIỆN TRẠNG TOÀN DỰ ÁN](#1-tổng-quan-hiện-trạng-toàn-dự-án)
2. [PHẦN 1: ĐỐI CHIẾU CHI TIẾT PACKAGE UI (@repo/ui)](#2-phần-1-đối-chiếu-chi-tiết-package-ui-repoui)
   - [2.1. Bảng đối chiếu tổng hợp theo thư mục](#21-bảng-đối-chiếu-tổng-hợp-theo-thư-mục)
   - [2.2. Phân tích sâu các thư mục có độ lệch](#22-phân-tích-sâu-các-thư-mục-có-độ-lệch)
     - [Thư mục `forms/`](#thư-mục-forms-đã-có-5-components-tách-srp-thiếu-5)
     - [Thư mục `feedback/shimmer/`](#thư-mục-feedbackshimmer-thiếu-19-shimmer--6-file-alias)
     - [Thư mục `filters/`](#thư-mục-filters-thiếu-hoàn-toàn)
     - [Thư mục `modals/`](#thư-mục-modals-thiếu-exportdatamodal--profilemodal)
     - [Thư mục `navigation/`](#thư-mục-navigation-thiếu-animatedtabnavigation-thật--assistivetouch)
     - [Thư mục `types/` & Assets Module](#thư-mục-types--khai-báo-ảnh-module)
     - [Thư mục `search/`, `tables/`, `effects/`](#thư-mục-search-tables-effects)
3. [PHẦN 2: ĐỐI CHIẾU TỪNG TỪ KHÓA CÔNG NGHỆ THEO KẾ HOẠCH CHUYỂN ĐỔI](#3-phần-2-đối-chiếu-từng-từ-khóa-công-nghệ-theo-kế-hoạch-chuyển-đổi)
   - [3.1. Hạ tầng Monorepo & Phạm vi App](#31-hạ-tầng-monorepo--phạm-vi-app)
   - [3.2. Framework, Routing & UI Core](#32-framework-routing--ui-core)
   - [3.3. Quản lý trạng thái, Dữ liệu & Mạng (State & Network)](#33-quản-lý-trạng-thái-dữ-liệu--mạng-state--network)
   - [3.4. Bản đồ, Vị trí & Cảm biến (Maps, Location & Hardware)](#34-bản-đồ-vị-trí--cảm-biến-maps-location--hardware)
   - [3.5. Bảo mật, Thiết bị & Tương tác Native](#35-bảo-mật-thiết-bị--tương-tác-native)
   - [3.6. Thành phần giao diện nâng cao (Advanced UI & Lists)](#36-thành-phần-giao-diện-nâng-cao-advanced-ui--lists)
   - [3.7. Triển khai, CI/CD, Test & Tài liệu](#37-triển-khai-cicd-test--tài-liệu)
4. [PHẦN 3: ĐÁNH GIÁ CÁC ĐIỂM BẤT THƯỜNG / SAI LỆCH QUAN TRỌNG](#4-phần-3-đánh-giá-các-điểm-bất-thường--sai-lệch-quan-trọng)
5. [PHẦN 4: LỘ TRÌNH ĐỀ XUẤT HOÀN THIỆN](#5-phần-4-lộ-trình-đề-xuất-hoàn-thiện)

---

## 1. TỔNG QUAN HIỆN TRẠNG TOÀN DỰ ÁN

| Hạng mục | Quy định trong Kế hoạch v2.0 | Thực tế trong `eatzy_mobile` | Đánh giá |
| :--- | :--- | :--- | :---: |
| **Cấu trúc Monorepo** | Turborepo + pnpm hoisted | Hoàn toàn tuân thủ (`.npmrc`, `pnpm-workspace.yaml`, `turbo.json`) | **100%** |
| **Số lượng App** | 3 App (`customer`, `driver`, `restaurant`) | **4 App** (có thêm `super-admin`) | **Lệch phạm vi** |
| **Số lượng Package** | 17 Package (@repo/*) | Đủ 17/17 package trong thư mục `packages/` | **100%** |
| **Hệ thống Font** | Antonio 7 weight + Tiếng Việt | Đã merge 93 glyphs tiếng Việt + ký hiệu `₫` vào cả 7 file TTF | **100%** |
| **Kiến trúc Router** | `src/app/` (Next.js style) | Đang đặt ở `app/` gốc của từng app | **Khác vị trí** |
| **Độ phủ công nghệ native** | Đầy đủ thư viện phần cứng | Đã dựng khung (facade) tốt, nhưng còn thiếu nhiều native module (MMKV, SecureStore, Mapbox, Location, FlashList) | **Cần cài đặt** |

---

## 2. PHẦN 1: ĐỐI CHIẾU CHI TIẾT PACKAGE UI (@repo/ui)

### 2.1. Bảng đối chiếu tổng hợp theo thư mục

| Thư mục | Frontend (Eatzy Web) | Mobile (Eatzy Mobile) | Trạng thái | Đánh giá / Bản chất kỹ thuật |
| :--- | :--- | :--- | :---: | :--- |
| **`assets/`** | 4 ảnh placeholder | 4 ảnh placeholder | **100% Khớp** | Đã copy đủ 4 ảnh brand vào `packages/ui/src/assets/placeholders/`. |
| **`auth/`** | `LoginForm`, `LoginIllustration` | `MobileLoginForm` | **Đã tối ưu** | `LoginIllustration` là panel tranh desktop, không dùng trên phone; đã thay bằng `MobileLoginForm`. |
| **`button.tsx`** | `<button>` HTML + CVA recipe | Re-export `primitives/Button` | **100% Khớp** | Chuyển sang `TouchableOpacity` + Haptic. |
| **`card.tsx`** | `<div>` HTML | `<View>` React Native | **100% Khớp** | Port sang View với styling NativeWind đồng bộ. |
| **`code.tsx`** | `<code>` HTML | `<View><Text>` | **100% Khớp** | Port sang Text font mono. |
| **`data/`** | `vietnamAdministrative.ts` | `vietnamAdministrative.ts` | **100% Khớp** | Dữ liệu hành chính Việt Nam 3 cấp. |
| **`feedback/`** | 8 components | 8 components | **100% Khớp** | Đầy đủ Skeleton, DotsLoader, LoadingOverlay, StatusBadge, ExportNotification, OfflineBanner, Shimmer, ToastShowcase. |
| **`feedback/shimmer/`** | 32 files shimmer chi tiết | 14 files (7 thật + 6 alias) | **Thiếu 19** | 6 file chỉ là re-export mượn tạm, thiếu 19 file shimmer chuyên biệt của web. |
| **`filters/`** | 2 components | **Chưa có thư mục** | **Thiếu 100%** | Thiếu `PremiumDateRangePicker` & `PremiumPriceRangeFilter`. |
| **`forms/`** | 10 components | 5 components | **Đã tách SRP** | Đã hoàn thành và tách riêng file độc lập: `InputField`, `FloatingLabelInput`, `CustomSelect` (dùng Sheet + FlashList), `NumberInput`, `AddressFields` (chọn Tỉnh $\rightarrow$ Quận $\rightarrow$ Phường cascade). Còn 5 component date/time picker sẽ chuyển đổi sau. |
| **`sheets/`** | Không có (Web dùng Drawer) | 7 components | **Vượt trội** | Bộ Bottom Sheet dùng chung `@gorhom/bottom-sheet: 5.2.14`: `Sheet`, `SheetList`, `SheetScrollView`, `SheetHeader`, `SheetFooter`, `SheetTextInput`, `VoucherPickerSheet`, `DishOptionPickerSheet`. Hỗ trợ kéo vuốt native, tablet maxWidth 600px, BackHandler Android. |
| **`dialog/`** | Modal HTML | 1 component | **Đã nâng cấp** | Component `Dialog` giữa màn hình cho các xác nhận quan trọng (SwipeConfirmation, Permission Disclosure) tách biệt với Bottom Sheet. |
| **`keyboard/`** | Không có (Web không cần) | 3 components | **Chuẩn Native** | Bộ xử lý bàn phím `react-native-keyboard-controller: 1.22.9`: `KeyboardAwareScreen`, `StickyComposer`, `useKeyboardInset`, tích hợp edge-to-edge Android và màn chat. |
| **`chat/`** | Chat Web | 4 components / files | **Chuẩn Native** | Giao diện nhắn tin `ChatMessageBubble`, `OrderChatView`, quản lý nháp tin nhắn `ChatDraftManager`, mẫu câu phản hồi nhanh. |
| **`lists/`** | Virtual list web | 3 components / hooks | **Vượt trội** | Bộ wrapper danh sách cao cấp `@shopify/flash-list`: `<List />`, `<InfiniteList />`, `useFlatPages`, `flattenSections`. |
| **`headers/`** | `ModernHeader`, `ModalHeader` | `ModernHeader` | **Thiếu 1** | Thiếu `ModalHeader` (header modal có hiệu ứng lấp lánh, nút đóng và toggle edit/view). |
| **`icons/`** | `lucide-react` | `lucide-react-native` | **100% Khớp** | Clean export `lucide-react-native` kèm type `IconProps`. |
| **`media/`** | `ImageWithFallback` (Next) | `ImageWithFallback` (Expo) | **Vượt trội** | Mobile có thêm cache disk-memory, blurhash, 5 chế độ placeholder, animation chuyển mượt. |
| **`modals/`** | 8 files (kèm cụm `export/`) | **Đã chuyển sang Sheet/Dialog** | **Đã tối ưu** | Các modal web được chuyển đổi theo nguyên tắc UX mobile: Modal chọn lựa $\rightarrow$ `Sheet`, Modal xác nhận $\rightarrow$ `Dialog`. |
| **`motion.ts`** | `framer-motion` | `moti` + `reanimated` | **100% Khớp** | Cung cấp `Motion.View`, `Motion.Text`, `AnimatePresence`. |
| **`navigation/`** | 5 components | 1 component + 1 alias | **Thiếu 3** | Có `LiquidGlassNavigation`. `AnimatedTabNavigation` đang là alias gán tạm. Thiếu `AssistiveTouchNavigation`. |
| **`primitives/`** | `Button`, `SwipeToConfirm` | `Button`, `SwipeToConfirm`, `Glass` | **Đã nâng cấp** | Bổ sung primitive `Glass.tsx` bọc `expo-blur` tương thích Android target. |
| **`providers/`** | 4 providers | 4 providers | **Vượt trội** | Đầy đủ `ThemeProvider`, `LoadingProvider`, `SwipeConfirmationProvider` (dùng `Dialog`), và `NotificationProvider` tích hợp `sonner-native: 0.24.0` (facade `notify`, rung haptics, khử trùng 2s, che giấu token/thẻ, tự động bắt lỗi TanStack Query v5 qua `MutationCache`). |
| **`recipes/`** | 3 files | 3 files | **100% Khớp** | `createRecipe.ts`, `button.ts`, `index.ts`. |
| **`search/`** | `SearchFilterBar`, `SearchPopup` | **Chưa có thư mục** | **Thiếu 100%** | Thanh tìm kiếm & popup tìm kiếm nhanh chưa có trên mobile. |
| **`tables/`** | 4 files (`DataTable`, v.v.) | **Chưa có thư mục** | **Đặc thù Web** | Bảng dữ liệu desktop nhiều cột (phù hợp Web hơn Mobile). |
| **`effects/`** | `HoverHighlight`, `TapRipple`, `FlyToCart` | **Chưa có thư mục** | **Web-specific** | Hiệu ứng rọi chuột không dùng trên cảm ứng; `FlyToCart` cần viết lại bằng Reanimated `measure()`. |
| **`types/`** | `assets.d.ts`, `css-modules.d.ts` | `nativewind-env.d.ts` | **Thiếu 1** | Thiếu `types/assets.d.ts` (`declare module "*.jpg"`), dẫn tới phải dùng `require()` thay vì `import`. |

---

### 2.2. Phân tích sâu các thư mục có độ lệch

#### Thư mục `forms/` (Đã có 5 components tách SRP, thiếu 5)
Bên `eatzy_frontend`, thư mục này có 10 component. Bên mobile đã hoàn thành việc chuẩn hóa và tách riêng từng component theo nguyên tắc **Single Responsibility**:
- **5 component ĐÃ HOÀN THÀNH**:
  1. [`InputField.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/forms/InputField.tsx): Ô nhập liệu chuẩn với icon, hint, error và helper text.
  2. [`FloatingLabelInput.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/forms/FloatingLabelInput.tsx): Ô nhập có nhãn nổi (floating label) hỗ trợ `forwardRef`.
  3. [`CustomSelect.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/forms/CustomSelect.tsx): Dropdown chọn lựa dạng Bottom Sheet (`Sheet` + `SheetList`), hỗ trợ thao tác kéo vuốt một tay.
  4. [`NumberInput.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/forms/NumberInput.tsx): Bộ nút tăng/giảm số lượng `[-]` `[+]` tách độc lập.
  5. [`AddressFields.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/forms/AddressFields.tsx): Khung chọn địa chỉ 3 cấp (Tỉnh/Thành -> Quận/Huyện -> Phường/Xã) cascade mượt mà sử dụng `vietnamAdministrative.ts` và `CustomSelect`.
- **5 component Date / Time picker còn lại (chuyển đổi sau)**:
  1. `CalendarDatePicker.tsx`: Lịch chọn ngày dạng popup bảng lưới.
  2. `DateRangePicker.tsx`: Chọn khoảng ngày (Từ ngày - Đến ngày).
  3. `PremiumDatePicker.tsx`: Bộ chọn ngày giao diện kính phát sáng, có các nút chọn nhanh (Hôm nay, 7 ngày trước...).
  4. `PremiumAddressPicker.tsx`: Hộp thoại tìm kiếm và chọn địa chỉ nâng cao.
  5. `TimeInput.tsx`: Ô chọn giờ/phút (dùng cho cài đặt giờ mở cửa của nhà hàng).

#### Thư mục `feedback/shimmer/` (Thiếu 19 shimmer & 6 file alias)
- **7 component có code vẽ thật**: `CartOverlayShimmer`, `OrderCardShimmer`, `OrderDetailDrawerShimmer`, `ProfileShimmer`, `RestaurantCardShimmer`, `TextShimmer`, `Skeleton`.
- **6 component chỉ là alias re-export mượn tạm**:
  - `CheckoutShimmer.tsx` -> re-export từ `CartOverlayShimmer`
  - `DataTableRowShimmer.tsx` -> re-export từ `ProfileShimmer`
  - `CurrentOrderCardShimmer.tsx` -> re-export từ `OrderCardShimmer`
  - `DriverOrderDetailDrawerShimmer.tsx` -> re-export từ `OrderDetailDrawerShimmer`
  - `NavItemShimmer.tsx` -> re-export từ `ProfileShimmer`
  - `WalletTransactionsShimmer.tsx` -> re-export từ `ProfileShimmer`
  - `RecentOrderCardShimmer.tsx` -> re-export từ `ProfileShimmer`
- **19 component hoàn toàn chưa có**: `CurrentOrdersDrawerShimmer`, `FloatingRestaurantCartShimmer`, `HistoryCardShimmer`, `LiquidGlassMobileNavigationShimmer`, `MagazineLayout8Shimmer`, `MessageItemShimmer`, `MobileMenuShimmer`, `OrderDetailsModalShimmer`, `OrderHistoryCardShimmer`, `OrderReviewTabShimmer`, `PersonalInfoShimmer`, `ProfileAvatarCardShimmer`, `RestaurantDetailShimmer`, `RestaurantMenuShimmer`, `ReviewItemShimmer`, `ReviewStatsShimmer`, `SavedAddressesShimmer`, `TransactionCardShimmer`, `TransactionRowShimmer`.

#### Thư mục `filters/` (Thiếu hoàn toàn)
- `PremiumDateRangePicker.tsx`: Dùng trong bộ lọc ví tiền và lịch sử đơn hàng của app Nhà hàng (`WalletFilterBar`, `OrderHistoryFilterModal`).
- `PremiumPriceRangeFilter.tsx`: Thanh trượt / nút bấm chọn tầm giá (dưới 50k, 50-100k, trên 100k) dùng trong app Khách hàng và Nhà hàng.

#### Thư mục `modals/` (Thiếu `ExportDataModal` & `ProfileModal`)
- `ExportDataModal.tsx` và thư mục con `modals/export/` (`ColumnSelection`, `FormatSelection`, `PreviewTable`, `ScopeSelection`): Hộp thoại xuất file Excel/PDF từ bảng dữ liệu.
- `ProfileModal.tsx`: Modal xem/sửa hồ sơ cá nhân.
- *Lưu ý:* `SwipeConfirmationModal.tsx` đã được chuyển đổi tối ưu sang React Native qua [`SwipeConfirmationProvider.tsx`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/ui/src/providers/SwipeConfirmationProvider.tsx).

#### Thư mục `navigation/` (Thiếu `AnimatedTabNavigation` thật & `AssistiveTouch`)
- `AnimatedTabNavigation.tsx`: Bên frontend là một thanh tab chuyển động phát sáng viền neon rất đẹp với 5 chủ đề màu (`indigo`, `blue`, `cyan`, `teal`, `purple`). Bên mobile hiện tại chỉ đặt một dòng alias: `export const AnimatedTabNavigation = LiquidGlassNavigation;`.
- `AssistiveTouchNavigation.tsx`: Phím điều hướng ảo trôi nổi trên màn hình (như phím Home ảo của iPhone). Chưa có trên mobile.

#### Thư mục `types/` & Khai báo ảnh Module
- Bên frontend có file [`types/assets.d.ts`](file:///c:/Users/OWNER/source/Eatzy/eatzy_frontend/packages/ui/src/types/assets.d.ts) chứa các dòng khai báo TypeScript như `declare module "*.jpg"` hay `declare module "*.png"`.
- Bên mobile chưa tạo file này, dẫn đến việc nếu viết `import placeholder from "./file.jpg"` thì trình biên dịch TypeScript sẽ báo lỗi không tìm thấy module ảnh (do đó vừa rồi phải dùng `require()`). Khi bổ sung file `assets.d.ts`, mobile sẽ dùng được cú pháp `import` đồng nhất với web.

#### Thư mục `search/`, `tables/`, `effects/`
- `search/`: `SearchFilterBar.tsx` và `SearchPopup.tsx` chưa có trên mobile.
- `tables/`: Các bảng dữ liệu lưới desktop (`DataTable`, `TableHeader`) phù hợp màn hình lớn, trên mobile các màn hình đang dùng danh sách thẻ (`FlatList`).
- `effects/`: `HoverHighlight` và `TapRipple` là đặc thù chuột máy tính. `FlyToCart` (hiệu ứng bay đĩa món ăn vào giỏ) cần viết lại bằng Reanimated `measure()` nếu muốn đem lên mobile.

---

## 3. PHẦN 2: ĐỐI CHIẾU TỪNG TỪ KHÓA CÔNG NGHỆ THEO KẾ HOẠCH CHUYỂN ĐỔI

### 3.1. Hạ tầng Monorepo & Phạm vi App

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 1 | **pnpm@9.0.0 / pnpm-workspace** | `pnpm-workspace.yaml`, `.npmrc` | **ĐÃ CÓ** | Hoạt động chuẩn xác, phân bổ workspace `apps/*` và `packages/*`. |
| 2 | **Turborepo ^2.6.1** | `turbo: ^2.6.1` trong `package.json` | **ĐÃ CÓ** | Pipeline cấu hình trong `turbo.json` chuẩn topo `^`. |
| 3 | **node-linker=hoisted** | File [`.npmrc`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/.npmrc) | **ĐÃ CÓ** | Đủ `node-linker=hoisted`, `shamefully-hoist=true`, `auto-install-peers=true`. |
| 4 | **Cổng Metro độc lập** | Scripts `dev:*` | **ĐÃ CÓ** | `customer` (8081), `driver` (8082), `restaurant` (8083), `super-admin` (8084). |
| 5 | **Phạm vi: 3 App** | Thư mục `apps/` | **LỆCH** | Hiện có **4 app** do có thêm `apps/super-admin`. Kế hoạch ban đầu nêu 2 app admin ở lại repo web. |
| 6 | **17 Package (@repo/*)** | Thư mục `packages/` | **ĐÃ CÓ ĐỦ** | Đủ 17 package: `api`, `config`, `eslint-config`, `fonts`, `hooks`, `lib`, `mappers`, `middleware`, `mock`, `models`, `socket`, `store`, `types`, `typescript-config`, `ui`, `utils`, `validation`. |

---

### 3.2. Framework, Routing & UI Core

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 7 | **Expo SDK + React Native** | `expo: ~52.0.0`, `react-native: 0.76.7` | **ĐÃ CÓ** | Chuẩn Expo 52. |
| 8 | **New Architecture (Hermes)** | `app.json` | **ĐÃ CÓ** | Đã bật `"newArchEnabled": true` cho tất cả các app. |
| 9 | **Expo Router** | `expo-router: ^58.0.26` | **ĐÃ CÓ** | Hoạt động tốt. Lưu ý: Thư mục router nằm ở `apps/<app>/app/` thay vì `apps/<app>/src/app/`. |
| 10 | **NativeWind v4** | `nativewind: ^4.2.7` | **ĐÃ CÓ** | Tích hợp sâu với Tailwind 3.4, biên dịch class trực tiếp sang style native. |
| 11 | **react-native-reanimated** | Node modules | **ĐÃ CÓ** | Có sẵn qua dependencies của Expo Router; đã facade qua `@repo/ui/src/motion.ts`. |
| 12 | **Moti** | `moti: ^0.30.0` | **ĐÃ CÓ** | Đã cài trong `@repo/ui`. |
| 13 | **Gesture Handler** | `react-native-gesture-handler` | **ĐÃ CÓ** | Có sẵn qua Expo. |
| 14 | **lucide-react-native** | `lucide-react-native: ^1.62.0` | **ĐÃ CÓ** | Thay thế hoàn hảo cho `lucide-react` của web. |
| 15 | **Font Antonio 7 weight** | `@repo/fonts` | **ĐÃ CÓ** | Đã nhúng 93 glyphs tiếng Việt + `₫` vào cả 7 weight. |
| 16 | **expo-image** | `expo-image: ^58.0.17` | **ĐÃ CÓ** | Đã cấu hình `cachePolicy="memory-disk"`, blurhash và placeholder. |
| 17 | **expo-blur (GlassTarget)** | `expo-blur: ^58.0.5` | **ĐÃ CÓ** | Primitive `Glass.tsx` bọc `BlurView` và hỗ trợ Android target ref. |

---

### 3.3. Quản lý trạng thái, Dữ liệu & Mạng (State & Network)

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 18 | **TanStack Query v5** | `@tanstack/react-query: ^5.59.20` | **ĐÃ CÓ** | Được cấu hình tập trung trong `@repo/lib/src/query/QueryProvider.tsx`. |
| 19 | **focusManager (AppState)** | `QueryProvider.tsx` | **ĐÃ CÓ** | Đã đăng ký lắng nghe `AppState.addEventListener("change")`. |
| 20 | **onlineManager (NetInfo)** | `@react-native-community/netinfo: 11.4.1` | **ĐÃ CÓ** | Đã cài trong `@repo/lib`, nối vào `onlineManager.setEventListener`, xử lý `isInternetReachable: null`, tự động resume mutations khi online, hook `useIsOnline()`, component `<OfflineBanner />` Reanimated. |
| 21 | **Query Persistence** | `@tanstack/react-query-persist-client: 5.104.5`, `@tanstack/query-sync-storage-persister: 5.104.5` | **ĐÃ CÓ** | Đã cấu hình `PersistQueryClientProvider` lưu trữ đồng bộ vào MMKV `eatzy-query` (key `eatzy-rq-cache`, throttle 1s, maxAge/gcTime 24h, buster `eatzy-cache-v1`), chính sách whitelist/blacklist chặt chẽ, tự động tắt khi Mock mode, xóa cache khi logout. |
| 22 | **Zustand + partialize** | `zustand: ^4.5.5` | **ĐÃ CÓ** | Đã cài, partialize chỉ lưu `user`, không lưu raw token unencrypted. |
| 23 | **react-native-mmkv** | `@repo/store/src/storage.ts` | **ĐÃ CÓ** | Đã cài `react-native-mmkv@^4.3.2` + `react-native-nitro-modules`, tách riêng 2 instance `eatzy-store` & `eatzy-query`, hỗ trợ dev fallback an toàn. |
| 24 | **React Hook Form + Zod** | `react-hook-form`, `zod` | **ĐÃ CÓ** | Nằm trong `@repo/lib`. |
| 25 | **Axios** | `axios: ^1.7.7` | **ĐÃ CÓ** | Nằm trong `@repo/api`. |
| 26 | **Dual-Mode Mock** | `mockAdapter.ts`, `mockDb` | **ĐÃ CÓ** | Đầy đủ mock adapter và 13 file dữ liệu mock. |
| 27 | **STOMP WebSocket thuần** | `@stomp/stompjs: ^7.0.0` | **ĐÃ CÓ** | Bỏ SockJS, chuyển sang endpoint native `/ws/websocket`. |

---

### 3.4. Bản đồ, Vị trí & Cảm biến (Maps, Location & Hardware)

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 28 | **@rnmapbox/maps** | `@rnmapbox/maps: 10.2.10` | **ĐÃ CÓ** | Đã cài bản 10.2.10, cấu hình config plugin `RNMapboxMapsDownloadToken` cho `customer` và `driver`, bộ component bản đồ dùng chung `@repo/ui/src/map` (`EatzyMapView`, `RestaurantMarker`, `CustomerMarker`, `DriverMarker` nội suy mượt, `UserMarker`, `RouteLine`, `MapFallback` cho Expo Go/mock mode), dịch vụ Directions API `@repo/api/directions` + hook TanStack Query `@repo/hooks/useDirectionsRoute` (làm tròn 4 số thập phân, hành lang 50m tránh gọi trùng). Thay thế `DriverMapSimulation` bằng `DriverMap` thật trên app driver. |
| 29 | **expo-location** | Cần thư viện vị trí | **ĐÃ CÓ** | Đã cài `~18.0.10`, cấu hình plugin cho 3 app, viết lại `useUserLocation` lấy GPS thật kèm cơ chế chống gọi trùng & fallback. |
| 30 | **Background Location** | `expo-task-manager: ~13.0.0` | **ĐÃ CÓ** | Đã cấu hình task chạy ngầm `EATZY_DRIVER_BACKGROUND_LOCATION_TASK` tại `apps/driver/src/features/online/background/driverLocationTask.ts`, hàng đợi FIFO circular buffer 50 điểm `driverLocationQueue.ts`, lọc GPS threshold 65m, 2 chế độ (`online_idle` 15s/25m vs `on_delivery` 5s/10m), tự động dừng và chuyển offline khi background auth thất bại, lưu trữ kiên cố MMKV `eatzy-driver-location-queue`. |
| 31 | **expo-keep-awake** | Cần giữ màn hình sáng | **ĐÃ CÓ** | Đã khai báo trực tiếp `~14.0.3` trong `@repo/hooks`, `driver`, `restaurant`; hook `useScreenAwake` với tag độc lập và toggle tiết kiệm pin trong cài đặt. |

---

### 3.5. Bảo mật, Thiết bị & Tương tác Native

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 32 | **expo-secure-store** | `expo-secure-store: ~14.0.1` | **ĐÃ CÓ** | Đã cài đặt, cấu hình `keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK` trong `@repo/store/src/secureStorage.ts`, nối vào `setRefreshTokenHandler` của `@repo/api` và `useAuthStore`. |
| 33 | **expo-local-authentication** | Sinh trắc học rút tiền (FaceID/Vân tay) | **CHƯA CÓ** | Chưa cài đặt gói này. |
| 34 | **expo-haptics** | Rung phản hồi thao tác quẹt SwipeToConfirm, điểm chạm chính | **ĐÃ CÓ** | Đã cài `expo-haptics: ~14.0.1` cho `@repo/ui` và 3 app (`customer`, `driver`, `restaurant`). Xây dựng lớp tiện ích dùng chung `@repo/ui/src/utils/haptics.ts` với API ngữ nghĩa (`selection`, `light`, `medium`, `heavy`, `success`, `warning`, `error`), cơ chế chống spam rung (throttle 60ms), áp dụng mẫu Dependency Injection (`configureHaptics`) tách rời hoàn toàn `@repo/ui` khỏi `@repo/store`, tiêm getter cài đặt người dùng từ MMKV (`useAppSettingsStore.hapticsEnabled`) tại `_layout.tsx` của từng app, hook `useHapticsSetting()`. Tích hợp vào `SwipeToConfirm` (vượt ngưỡng 85% & hoàn tất quẹt), `Button` (prop `haptic`), tab navigation, bật/tắt online tài xế, nhận/từ chối offer, nhận đơn/xong món quán ăn kèm switch bật/tắt trong màn cài đặt. |
| 35 | **expo-audio / expo-av** | Chuông báo đơn hàng mới / offer tài xế | **ĐÃ CÓ** | Đã cài đặt `expo-audio: ~0.3.5` (thay thế hoàn toàn `expo-av` lỗi thời) cho `@repo/lib` và 3 app (`restaurant`, `driver`, `customer`). Xây dựng engine âm thanh độc lập `@repo/lib/audio` (`AlertSound`) với API `play`, `startLoop`, `stopLoop`, `stopAll`, `preload`, trần thời lượng an toàn (60s cho KDS, 15s cho Offer tài xế trong `@repo/config`), cấu hình audio mode phát xuyên chế độ im lặng iPhone (`playsInSilentMode: true`) và hạ nhỏ nhạc nền Android (`shouldDuckAndroid: true`). Quản lý vòng đời `AppState` (tạm dừng khi app xuống nền, khôi phục khi lên foreground). Tách rời store qua Dependency Injection (`configureAlertSound`). Hook khử trùng `@repo/hooks` (`useNewOrderAlert`, `useOfferAlert`, `useMessageSound`, `useSoundSetting`) không báo động giả khi mở app/tải danh sách lần đầu, dừng ngay khi xác nhận đơn. Tích hợp cài đặt âm lượng và bật/tắt âm báo lưu MMKV `eatzy-app-settings`. Tài liệu chi tiết `docs/AUDIO_ASSETS.md` và cơ chế fallback an toàn trong dev. |
| 36 | **expo-notifications** | Push notifications native (FCM/APNs) | **CHƯA CÓ** | Chưa cài đặt gói này (phục vụ push từ xa qua server). |
| 37 | **expo-image-picker / manipulator** | Chụp/chọn và nén ảnh giấy tờ tài xế | **CHƯA CÓ** | Chưa cài đặt gói này. |
| 38 | **expo-file-system / expo-sharing** | Xuất báo cáo Excel/CSV và chia sẻ | **MỚI CÓ 1/2** | `expo-file-system` đã có sẵn, nhưng `expo-sharing` chưa cài. |
| 39 | **expo-web-browser** | Mở cổng thanh toán (AuthSession) | **CHƯA CÓ** | Chưa cài đặt gói này. |

---

### 3.6. Thành phần giao diện nâng cao (Advanced UI & Lists)

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 40 | **@shopify/flash-list** | Danh sách dài hiệu năng cao | **ĐÃ CÓ** | Đã cài đặt `@shopify/flash-list: 1.7.3` (bản tương thích chính thức của Expo SDK 52) cho `@repo/ui` và cả 4 ứng dụng (`customer`, `driver`, `restaurant`, `super-admin`). Xây dựng bộ wrapper danh sách cao cấp tại `@repo/ui/src/lists`: component `<List />` (bắt buộc `keyExtractor`, tích hợp empty state tùy biến, placeholder Shimmer loading, tự động padding safe area), component `<InfiniteList />` (kết nối trực tiếp TanStack Query `useInfiniteQuery`, bảo vệ debounce chống gọi trùng `onEndReached`, footer loading & nút thử lại khi lỗi mạng, pull-to-refresh độc lập với state `isRefreshingByUser`), hook `useFlatPages` (làm phẳng và khử trùng dữ liệu theo ID), và bộ tiện ích `flattenSections` / `useFlattenSections` (hỗ trợ danh sách có nhóm/tiêu đề dính sticky headers và `getItemType`). Di chuyển triệt để màn hình KDS nhà hàng (`OrderCard` bọc `React.memo`), thanh trượt ngang `RestaurantSlider`, và màn hình Home khách hàng (loại bỏ lỗi lồng ScrollView cùng chiều bằng cách cấu trúc header vào `ListHeaderComponent`). |
| 41 | **@gorhom/bottom-sheet** | Kéo vuốt chọn món, voucher, địa chỉ | **ĐÃ CÓ** | Đã cài `@gorhom/bottom-sheet: 5.2.14` tương thích Reanimated 4 & Gesture Handler 3. Xây dựng bộ component `@repo/ui/src/sheets` (`Sheet`, `SheetList`, `SheetScrollView`, `SheetHeader`, `SheetFooter`, `SheetTextInput`, `VoucherPickerSheet`, `DishOptionPickerSheet`). Bọc `BottomSheetModalProvider` tại Root Layout phủ lên trên Tab Bar, xử lý chặn nút Back Android và responsive tablet maxWidth 600px. Đã chuyển đổi `CustomSelect`, `OrderDetailModal`, `OfferAlertModal` và tách component `Dialog`. |
| 42 | **sonner-native** | Toast thông báo đẹp chuẩn native | **ĐÃ CÓ** | Đã cài `sonner-native: 0.24.0`, thay thế NotificationProvider tự viết cũ, cung cấp facade `notify` (`success`, `error`, `warning`, `info`, `promise`, `dismiss`), rung haptics, cơ chế khử trùng spam toast (2000ms), tự động che giấu dữ liệu nhạy cảm (tokens/thẻ/mật khẩu), giữ nguyên 100% backward compatibility cho `useNotification` / `showNotification`, và kết nối xử lý lỗi tập trung `getErrorMessage` với `MutationCache` / `QueryCache` của TanStack Query v5. |
| 43 | **Biểu đồ (victory-native / gifted-charts)** | Biểu đồ doanh thu nhà hàng | **CHƯA CÓ** | Chưa cài thư viện vẽ biểu đồ. |
| 44 | **react-native-keyboard-controller** | Xử lý bàn phím màn chat mượt mà | **ĐÃ CÓ** | Đã cài `react-native-keyboard-controller: 1.22.9`, bọc `KeyboardProvider` với `statusBarTranslucent` & `navigationBarTranslucent` tại Root Layout cả 4 app, bộ component bàn phím `@repo/ui/src/keyboard` (`KeyboardAwareScreen`, `StickyComposer`, `useKeyboardInset`), tích hợp edge-to-edge Android và màn chat tài xế (`DriverChatScreen`), khách hàng (`CustomerChatScreen`). |
| 45 | **DatePickers Native** | `@react-native-community/datetimepicker` | **CHƯA CÓ** | Thư mục `filters/` và các date picker trong `forms/` chưa được cài native. |

---

### 3.7. Triển khai, CI/CD, Test & Tài liệu

| STT | Từ khóa Kế hoạch | Hiện trạng `eatzy_mobile` | Trạng thái | Đánh giá chi tiết |
| :---: | :--- | :--- | :---: | :--- |
| 46 | **`eas.json` (EAS Build / Update / Submit)** | Cấu hình cloud build của Expo | **CHƯA CÓ** | Chưa tạo file `eas.json`. |
| 47 | **`app.config.ts` (Dynamic Config)** | Đổi bundle ID theo môi trường (`APP_VARIANT`) | **CHƯA CÓ** | Đang dùng file tĩnh `app.json`. |
| 48 | **CI/CD (`.github/workflows/`)** | Tự động lint, check-types, build | **CHƯA CÓ** | Chưa có thư mục `.github/`. |
| 49 | **Test Runner (Node Test Runner / Jest)** | Unit & Logic Tests | **ĐÃ CÓ** | Đã cấu hình test runner tích hợp (`tsx --test`) với 137 unit tests trên toàn bộ monorepo (78 tests trong `@repo/ui`, 44 tests trong `@repo/lib`, 15 tests trong `driver`), kiểm thử toàn diện haptics, audio, location queue, cache persistence, sheets, custom select, error formatter, notification facade. |
| 50 | **Maestro** | Kiểm thử E2E tự động | **CHƯA CÓ** | Chưa cấu hình. |
| 51 | **Sentry (@sentry/react-native)** | Báo cáo crash ứng dụng | **CHƯA CÓ** | Chưa cài đặt. |
| 52 | **Tài liệu (`docs/`)** | `PROJECT_ARCHITECTURE_SPECIFICATION.md`, `SYNC.md`, `README.md`, `.env.example`, `ROOT_PROVIDERS.md`, `SHEETS.md`, `NOTIFICATIONS_IN_APP.md` | **ĐÃ CÓ ĐỦ** | Đầy đủ tài liệu kiến trúc, hướng dẫn dev, mapping commit, kiến trúc providers và bottom sheets/toasts. |

---

## 4. PHẦN 3: ĐÁNH GIÁ CÁC ĐIỂM BẤT THƯỜNG / SAI LỆCH QUAN TRỌNG

### 1. Số lượng App trong Monorepo
- **Kế hoạch v2.0:** Mục 1 & Mục 3 nêu rõ chỉ đưa **3 app** (`customer`, `driver`, `restaurant`), giữ 2 app admin ở lại web vì bảng dữ liệu và biểu đồ lớn.
- **Thực tế:** Thư mục `apps/` hiện có thêm [`apps/super-admin`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/apps/super-admin). Cần quyết định giữ lại bản mobile rút gọn này hay loại bỏ theo đúng kế hoạch ban đầu.

### 2. Vị trí thư mục Expo Router
- **Kế hoạch v2.0:** Mục 6 nêu đường dẫn router là `apps/<app>/src/app/` (để controller mỏng nằm cạnh `src/features/`).
- **Thực tế:** Hiện tại Expo Router đang nằm trực tiếp tại `apps/<app>/app/`. Cần cân nhắc giữ nguyên hay di chuyển vào `src/app/` (Expo Router hỗ trợ cả 2 cách nếu cấu hình `root` trong `package.json`).

### 3. Cạm bẫy định dạng tiền tệ `formatVnd` (Hermes Engine)
- **Cảnh báo Kế hoạch (Mục 19):** `Intl.NumberFormat` và `toLocaleString` hành xử không nhất quán giữa Hermes trên Android và iOS.
- **Thực tế:**
  - File [`packages/utils/src/index.ts`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/utils/src/index.ts) đã làm chuẩn bằng Regex thủ công: `.replace(/\B(?=(\d{3})+(?!\d))/g, ".")`.
  - Nhưng file [`packages/lib/src/currency.ts`](file:///c:/Users/OWNER/source/Eatzy/eatzy_mobile/packages/lib/src/currency.ts) vẫn đang dùng `toLocaleString("vi-VN")` và `new Intl.NumberFormat()`. Cần đồng bộ hóa về một hàm thủ công dùng chung.

---

## 5. PHẦN 4: LỘ TRÌNH ĐỀ XUẤT HOÀN THIỆN

Dựa trên kết quả rà soát, các hạng mục cần thực hiện được chia theo độ ưu tiên:

```mermaid
graph TD
    A["Giai đoạn 1: Nền tảng Lưu trữ & Bảo mật"] --> B["Giai đoạn 2: Bổ sung Component Forms & UI"]
    B --> C["Giai đoạn 3: Tích hợp Bản đồ & Phần cứng"]
    C --> D["Giai đoạn 4: Danh sách mượt & Tương tác Native"]
    D --> E["Giai đoạn 5: Đóng gói EAS & Kiểm thử"]
```

1. **Giai đoạn 1: Nền tảng Lưu trữ & Bảo mật (Ưu tiên cao nhất)**
   - Cài đặt `react-native-mmkv` để kích hoạt bộ nhớ đồng bộ cho Zustand, thay thế `memoryStorage`.
   - Cài đặt `expo-secure-store` để lưu trữ Refresh Token trên Keychain/Keystore thay vì để trống.
   - Bổ sung `types/assets.d.ts` trong `@repo/ui` để hỗ trợ import ảnh `.jpg`/`.png` chuẩn TypeScript.

2. **Giai đoạn 2: Bổ sung Component Forms & UI bị khuyết**
   - Port các component form quan trọng: `AddressFields` (chọn tỉnh/huyện/xã), `NumberInput`, `TimeInput`.
   - Tạo các bộ chọn ngày: `CalendarDatePicker`, `PremiumDatePicker`.
   - Tạo thư mục `filters/` (`PremiumPriceRangeFilter`, `PremiumDateRangePicker`).
   - Nâng cấp `AnimatedTabNavigation` chuẩn Reanimated thay vì alias tạm.

3. **Giai đoạn 3: Tích hợp Bản đồ & Phần cứng**
   - Cài đặt `expo-location` (thay thế tọa độ tĩnh trong `useUserLocation`).
   - Cài đặt `@rnmapbox/maps` cho app tài xế (thay thế `DriverMapSimulation`).
   - Cài đặt `expo-task-manager` cho luồng vị trí chạy ngầm của tài xế.

4. **Giai đoạn 4: Danh sách mượt & Tương tác Native (UX)**
   - Cài đặt `@shopify/flash-list` cho danh sách nhà hàng, đơn hàng, tin nhắn.
   - Cài đặt `@gorhom/bottom-sheet` cho giỏ hàng, chọn địa chỉ, chọn voucher.
   - Cài đặt `expo-haptics`, `sonner-native` và `expo-notifications`.

5. **Giai đoạn 5: Đóng gói EAS & Kiểm thử**
   - Tạo file `eas.json` với 3 profile (`development`, `preview`, `production`).
   - Chuyển đổi `app.json` sang `app.config.ts` để đọc biến môi trường linh hoạt.
   - Cấu hình Jest runner và Maestro E2E test.
