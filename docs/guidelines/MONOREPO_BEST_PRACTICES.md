# Hướng dẫn Monorepo & Tận dụng Shared Packages (@repo/*)

Dự án **Eatzy Mobile** được tổ chức dưới dạng Monorepo quản lý bởi `pnpm workspace` và `Turbo`. Trước khi viết bất kỳ hàm utility, component, hoặc hook mới nào, **bắt buộc phải tra cứu các shared packages** để tránh viết lại code đã có sẵn.

---

## 1. Bản đồ Shared Packages (`packages/*`)

| Package | Mục đích chính | Các tài nguyên tiêu biểu có sẵn |
| :--- | :--- | :--- |
| **`@repo/ui`** | Design System & UI Components chuẩn Eatzy | `Button`, `ModernHeader`, `List` (FlashList bọc sẵn), `Sheet` (BottomSheet), `SheetTextInput`, `OrderCardShimmer`, `haptic`, `toast`, Icons (`LucideIcon`), `useSwipeConfirmation` |
| **`@repo/api`** | Tầng gọi HTTP REST API & Mock Adapter | `http` (Axios client bọc sẵn JWT refresh), `orderApi`, `authApi`, `restaurantApi`, `dishApi`, `mockAdapter.ts` |
| **`@repo/mock`** | Cơ sở dữ liệu in-memory tập trung | `mockDb`, `MOCK_ORDERS`, `MOCK_RESTAURANTS`, `MOCK_DISHES`, `MOCK_DRIVERS`, `mockAuthenticate` |
| **`@repo/store`** | Quản lý trạng thái toàn cục (Zustand) | `useAuthStore` (token, user, logout), `useRestaurantStore` (isStoreOpen), `useAppSettingsStore` (sound, haptic, keepAwake), `useCartStore` |
| **`@repo/hooks`** | Các React Hook dùng chung | `useNewOrderAlert`, `useKeepAwakeSetting`, `useHapticsSetting`, `useSoundSetting`, `useScreenAwake` |
| **`@repo/lib`** | Thư viện & hàm bổ trợ pure logic | `formatVnd` (format tiền tệ 100.000 ₫), `QueryProvider`, cấu hình âm thanh `configureAlertSound` |
| **`@repo/types`** | TypeScript Types & DTOs | `OrderResponse`, `Order`, `Restaurant`, `Dish`, `IBackendRes`, `Customer`, `DriverProfile` |
| **`@repo/fonts`** | Phông chữ chuẩn Eatzy | `useEatzyFonts` (Inter, Outfit, Plus Jakarta Sans) |
| **`@repo/models`** | Domain Models & Validation | Zod schemas, validation rules |

---

## 2. Quy tắc "Check Before Code" (Tra cứu trước khi viết)

### Quy tắc 1: Luôn dùng Format tiền tệ từ `@repo/lib`
- ❌ **Không tự viết**:
  ```typescript
  const formatMoney = (amount: number) => amount.toLocaleString("vi-VN") + "đ";
  ```
- ✅ **Luôn import**:
  ```typescript
  import { formatVnd } from "@repo/lib";
  // Kết quả: formatVnd(75000) -> "75.000 ₫"
  ```

### Quy tắc 2: Dùng `List` thay vì `FlatList` hay `FlashList` thô
- Component `List` trong `@repo/ui` đã được cấu hình sẵn:
  - Tích hợp `@shopify/flash-list` với hiệu năng 60-120fps.
  - Tích hợp sẵn Skeleton Loading (`renderSkeleton`, `skeletonCount`).
  - Tích hợp sẵn Empty State (`emptyTitle`, `emptyDescription`).
  - Tự động tính toán khoảng cách đáy an toàn (`bottomSpacing`).

### Quy tắc 3: Dùng `haptic` và `toast` từ `@repo/ui`
- Không cài thêm thư viện toast hay haptic riêng vào từng app:
  ```typescript
  import { haptic, toast } from "@repo/ui";

  haptic.success();
  toast.success("Xác nhận thành công!");
  ```

### Quy tắc 4: Không import chéo giữa các App
- ❌ **Cấm**: `apps/restaurant` import trực tiếp file từ `apps/driver` hoặc `apps/customer`.
- ✅ **Chuẩn**: Nếu có code dùng chung giữa 2 app trở lên, hãy đưa code đó vào thư mục `packages/` tương ứng (`@repo/ui`, `@repo/hooks`, `@repo/lib`, v.v.).

---

## 3. Lệnh kiểm tra Type toàn bộ Monorepo
Để kiểm tra tính toàn vẹn type trên toàn bộ monorepo:
```bash
# Chạy typecheck trên từng app
pnpm --filter restaurant check-types
pnpm --filter driver check-types
pnpm --filter customer check-types

# Chạy typecheck trên packages
pnpm --filter @repo/api check-types
pnpm --filter @repo/mock check-types
```
