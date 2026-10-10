# Thiết kế State, Component & Tối ưu FlashList

Tài liệu này hướng dẫn cách phân tách trạng thái (State Separation) và phòng ngừa lỗi rò rỉ trạng thái khi FlashList tái sử dụng View (View Recycling).

---

## 1. Phân biệt State Cấp Màn hình vs State Cấp Thẻ (Item Cell)

| Đặc tính | Screen-level State (Màn hình cha) | Item-level State (Thẻ con) |
| :--- | :--- | :--- |
| **Ví dụ** | `activeTab`, `selectedOrder`, `todayStats` | `isExpanded`, `isSelected`, `editingQuantity` |
| **Nơi lưu** | `useState` tại `orders.tsx` | ❌ **Không được lưu trong item component!** |
| **Cách truyền** | Truyền xuống item cell dạng `props` thuần | Phải nhận từ parent hoặc `item.id` |
| **Ảnh hưởng FlashList** | An toàn 100% | Gây lỗi rò rỉ trạng thái (View Recycling bug) |

---

## 2. Lỗi Tái sử dụng View của FlashList là gì?

### ❌ Kịch bản lỗi kinh điển
1. Trong component `<OrderCard />` bạn viết:
   ```typescript
   // SAI LẦM:
   export function OrderCard({ order }) {
     const [isExpanded, setIsExpanded] = useState(false);
     ...
   }
   ```
2. Người dùng bấm mở rộng thẻ đơn hàng số 1 (`isExpanded = true`).
3. Người dùng cuộn danh sách xuống dưới. FlashList sẽ **tái chế (recycle)** container native view của thẻ số 1 để render thẻ số 8.
4. **Hậu quả**: Thẻ số 8 tự nhiên bị mở rộng ngay khi vừa xuất hiện trên màn hình, dù người dùng chưa từng bấm vào thẻ số 8!

### ✅ Giải pháp: "Pure Stateless Components"
- Component được truyền vào `renderItem` phải là **Stateless Component**:
  - Không chứa `useState` phụ thuộc vào danh tính của item.
  - Được bọc trong `React.memo` để tối ưu số lần re-render.
  - Nếu cần chọn, mở rộng, hoặc xóa: truyền ID lên Màn hình cha xử lý thông qua callbacks (`onSelect(item.id)`, `onAccept(item.id)`).

---

## 3. Quy tắc `extraData` và `keyExtractor` khi đổi Tab

Khi chuyển đổi tab hiển thị các tập dữ liệu khác nhau trên cùng một `<List />`:
```tsx
<List
  data={displayedOrders}
  extraData={activeTab} // <-- BẮT BUỘC: Giúp FlashList nhận biết context đổi
  keyExtractor={(item) => item.id} // <-- BẮT BUỘC: Khóa định danh duy nhất (không dùng index!)
  renderItem={renderOrderItem}
/>
```
- **`keyExtractor`**: Luôn dùng ID duy nhất (`item.id`), không bao giờ dùng `(_, index) => String(index)` vì index sẽ làm view recycling gán sai dữ liệu khi danh sách thêm bớt phần tử.
- **`extraData`**: Bất kỳ biến nào ở ngoài mà `renderItem` hoặc logic header phụ thuộc vào (như `activeTab`, theme) phải được khai báo trong `extraData`.
