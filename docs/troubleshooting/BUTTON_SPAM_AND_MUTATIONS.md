# Phòng ngừa Lỗi Spam Nút Bấm & Đột biến Kép (Button Spam & Mutation Race Conditions)

Tài liệu này ghi lại các giải pháp kỹ thuật đã triển khai trong Eatzy để ngăn chặn hiện tượng người dùng nhấn liên tục vào nút hành động (spam click, double-tap).

---

## 1. Hiện tượng & Tác hại

### Hiện tượng
- Khi nhận đơn hoặc báo xong món, người dùng sốt ruột bấm 2-3 lần liên tiếp vào nút "Bắt đầu nấu" hoặc "Xong món".
- Khi đặt hàng hoặc nạp tiền ví, người dùng bấm nhiều lần nút "Thanh toán".

### Tác hại
- **Tạo ra nhiều request trùng lặp**: Gửi 2-3 request cùng lúc tới Backend, dẫn đến lỗi xung đột dữ liệu (Optimistic Lock Exception), đơn hàng bị duplicate hoặc trừ tiền 2 lần.
- **Rung Haptic & Toast bị dồn dập**: Giao diện bị chớp giật, thông báo toast hiện chồng chéo lên nhau.

---

## 2. Các tầng phòng thủ chuẩn hóa trong Eatzy

### Tầng 1: Vô hiệu hóa nút bấm ngay lập tức bằng `isActionLoading`
Trong hook nghiệp vụ (`useRestaurantOrders`), luôn gom trạng thái `isPending` của tất cả các mutation:
```typescript
export function useRestaurantOrders() {
  ...
  return {
    ...
    isActionLoading: acceptMutation.isPending || readyMutation.isPending || rejectMutation.isPending,
  };
}
```
Tại component nút bấm hoặc thẻ đơn hàng:
```tsx
<TouchableOpacity
  disabled={isActionLoading} // <-- Vô hiệu hóa ngay lập tức
  onPress={() => onAccept(order.id)}
  className={cn(
    "px-4 py-2 rounded-2xl bg-lime-500",
    isActionLoading && "opacity-50"
  )}
>
  {isActionLoading ? <LoadingSpinner size="sm" /> : <Text>Bắt đầu nấu</Text>}
</TouchableOpacity>
```

---

### Tầng 2: Rung phản hồi tức thì (Haptic Feedback)
Người dùng thường bấm nhiều lần vì họ không cảm nhận được app đã tiếp nhận thao tác hay chưa.
- Khi người dùng chạm nút, kích hoạt ngay lập tức:
  ```typescript
  haptic.selection(); // Rung nhẹ phản hồi tiếp nhận
  ```
- Khi mutation hoàn thành:
  ```typescript
  haptic.success(); // Rung xác nhận thành công
  ```

---

### Tầng 3: Sử dụng Thanh trượt Xác nhận (`useSwipeConfirmation`) cho thao tác quan trọng
Đối với các hành động rủi ro cao hoặc không thể đảo ngược (như: **Đăng xuất**, **Hủy đơn hàng**, **Từ chối đơn hàng**, **Xác nhận giao hàng thành công**):
- Tuyệt đối **không dùng nút bấm thông thường**.
- Sử dụng hook `useSwipeConfirmation` từ `@repo/ui`:
  ```tsx
  const { confirm } = useSwipeConfirmation();

  const handleCancel = () => {
    confirm({
      title: "Hủy đơn hàng này?",
      description: "Thao tác này sẽ hoàn tiền lại cho khách hàng và không thể hoàn tác.",
      confirmText: "Quẹt sang phải để hủy",
      type: "destructive",
      onConfirm: async () => {
        await cancelOrder(orderId);
      },
    });
  };
  ```
- **Ưu điểm**:
  - Loại bỏ 100% rủi ro bấm nhầm hoặc spam click.
  - Mang lại trải nghiệm cao cấp (tương tự trượt mở khóa hoặc trượt xác nhận chuyển tiền ngân hàng).
