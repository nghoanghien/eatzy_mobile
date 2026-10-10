# Hướng dẫn API & Cơ chế Mock Dữ liệu Toàn cục (Centralized Mock)

Tài liệu này quy định kiến trúc kết nối API, quản lý Cache dữ liệu và cơ chế Mock tập trung trong dự án **Eatzy Mobile**.

---

## 1. Nguyên tắc Cốt lõi: "Không bao giờ Mock Cục bộ"

### ❌ Vấn đề trước đây
- Các component/screen tự import một mảng `MOCK_DATA` cục bộ (ví dụ `MOCK_RESTAURANT_ORDERS` trong thư mục của app).
- Khi backend thật hoàn thành hoặc mock server cập nhật, phải đi tìm từng màn hình để xóa mock, dễ gây sót code chết (dead code) hoặc dữ liệu không đồng bộ giữa 3 app (Customer, Driver, Restaurant).

### ✅ Tiêu chuẩn hiện tại
- **Mọi yêu cầu lấy dữ liệu đều phải gọi qua `@repo/api`** (ví dụ: `orderApi.getMyRestaurantOrders(...)`).
- Toàn bộ dữ liệu giả lập được quản lý **DUY NHẤT một nơi** tại package `@repo/mock` (`mockDb`).
- Layer mạng (`@repo/api/src/mockAdapter.ts`) sẽ tự động đánh chặn (intercept) request và truy vấn vào `mockDb`.
- **Màn hình và Hook UI hoàn toàn không biết và không quan tâm dữ liệu đến từ Server thật hay Mock!** Khi cắm URL backend thật, toàn bộ app sẽ chạy trực tiếp với backend mà không cần sửa bất kỳ 1 dòng code UI nào.

---

## 2. Kiến trúc Luồng Dữ liệu (Data Flow Architecture)

```mermaid
graph TD
    UI[Màn hình / Hook UI] -->|Gọi hàm nghiệp vụ| API["@repo/api (orderApi, authApi,...)"]
    API --> HTTP[HTTP Client / Axios]
    HTTP -->|Nếu MOCK_ENABLED hoặc Backend Offline| Adapter["mockAdapter.ts (Tự động chặn)"]
    HTTP -->|Nếu Backend Online & Real URL| Backend[Golang / Spring Backend Server]
    Adapter --> MockDB["@repo/mock (mockDb Stateful Database)"]
    MockDB --> DataFiles["packages/mock/src/data/*.mock.ts"]
```

---

## 3. Cách thêm hoặc mở rộng dữ liệu Mock

Khi cần thêm dữ liệu mẫu (ví dụ thêm đơn hàng mới, món ăn mới, tài xế mới):

1. **Bước 1**: Mở thư mục `packages/mock/src/data/`:
   - `orders.mock.ts`: Dữ liệu đơn hàng (`MOCK_ORDERS`).
   - `dishes.mock.ts`: Món ăn, topping, định lượng.
   - `restaurants.mock.ts`: Thông tin nhà hàng, giờ mở/đóng cửa.
   - `drivers.mock.ts`, `customers.mock.ts`: Tài xế, khách hàng.
2. **Bước 2**: Thêm dữ liệu vào mảng tương ứng.
3. **Bước 3**: Kiểm tra method xử lý trong `packages/mock/src/services/mockDb.ts`:
   - `mockDb` lưu trạng thái in-memory mô phỏng một cơ sở dữ liệu thật (hỗ trợ thêm, sửa, xóa, lọc trạng thái, tìm kiếm).
4. **Bước 4**: Kiểm tra endpoint routing trong `packages/api/src/mockAdapter.ts`:
   - Đảm bảo regex URL khớp với URL mà `@repo/api` gọi.

---

## 4. Chuẩn mực TanStack Query trong Hooks

Khi xây dựng hook lấy dữ liệu (ví dụ `useRestaurantOrders`, `useCustomerOrders`):

### 1. Đặt Query Key rõ ràng & phân cấp
```typescript
export const restaurantOrdersKeys = {
  all: ["orders", "my-restaurant"] as const,
  active: () => [...restaurantOrdersKeys.all, "active"] as const,
  detail: (id: string | number) => [...restaurantOrdersKeys.all, "detail", id] as const,
};
```

### 2. Live Polling mô phỏng Real-time
```typescript
const query = useQuery({
  queryKey: restaurantOrdersKeys.active(),
  queryFn: async () => {
    const response = await orderApi.getMyRestaurantOrders({ filter: statusFilter, size: 100 });
    return (response?.data?.result || []).map(mapOrderResponseToRestaurantOrder);
  },
  staleTime: 0,
  refetchInterval: 5000, // 5 giây tự động đồng bộ ngầm
});
```

### 3. Mutations luôn đi kèm Cache Invalidation
Khi thực hiện hành động làm thay đổi dữ liệu (nhận đơn, hủy đơn, chuyển trạng thái):
```typescript
const acceptMutation = useMutation({
  mutationFn: (orderId: number) => orderApi.acceptOrder(orderId),
  onSuccess: () => {
    // Tự động làm mới cache của toàn bộ danh sách đơn
    queryClient.invalidateQueries({ queryKey: restaurantOrdersKeys.all });
  },
});
```

### 4. Tách biệt Data Layer và UI State
- Hook API (`useRestaurantOrders`) **chỉ quản lý**: fetching, caching, mutations, loading states, error states.
- Hook API **không lưu**: `activeTab`, `selectedOrder`, format tiền tệ `formatVnd`. Những thứ này thuộc về Màn hình UI cha.
