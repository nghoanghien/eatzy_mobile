# Thông báo đẩy khi app đã tắt

Có ở app khách, tài xế và quán, trên Android. Super-admin không có. iPhone chưa có: cần tài khoản Apple Developer trả phí.
Phần server ở `eatzy_microservices/docs/PUSH_NOTIFICATIONS.md`.

## Bật lên

1. Tạo dự án trên [Firebase console](https://console.firebase.google.com) (gói miễn phí là đủ).
2. Thêm 3 app Android: `com.eatzy.customer`, `com.eatzy.driver`, `com.eatzy.restaurant`.
3. Tải `google-services.json` và đặt vào thư mục từng app (một file chứa cả 3 app cũng được):

   ```
   apps/customer/google-services.json
   apps/driver/google-services.json
   apps/restaurant/google-services.json
   ```

   File đã nằm trong `.gitignore`. Mỗi người build tự đặt file vào máy mình.
4. Build lại app. Lần đầu Gradle tải thêm thư viện `com.google.firebase:firebase-messaging` từ kho của Google.

Không có file thì app vẫn build và chạy như trước, chỉ không có thông báo đẩy và không kèm thư viện Firebase.

## Cách chạy

- `usePush` (`packages/app-ui/src/order-live/usePush.ts`) gửi token lên server sau khi đăng nhập và khi token đổi; đăng xuất thì ngừng.
- `PushService.kt` (`packages/app-ui/modules/live-order`) nhận tin kể cả khi app đã tắt, và dùng chung kênh thông báo với `Notifications.kt`.
- App đang mở thì không hiện, vì app đã báo theo cách riêng. Cùng một tin chỉ hiện một lần.
- Tắt thông báo tin nhắn trong Settings của app khách thì tin nhắn cũng không đẩy.

## Không nhận được?

- App bị **Buộc dừng** trong Cài đặt Android sẽ không nhận gì cho tới khi mở lại. Vuốt tắt bình thường thì vẫn nhận.
- Một số máy (TECNO, Xiaomi, OPPO…) tự chặn app chạy nền: cho phép app *Tự khởi chạy* và tắt tối ưu pin cho app.
- Máy không có dịch vụ Google Play thì không có thông báo đẩy.
