# Demo trên iPhone: thông báo, Live Activity, Dynamic Island

Tài liệu này dành cho việc **demo**, không phải để đưa app lên App Store.

## Tóm tắt

```bash
pnpm install
pnpm release:ios all --simulator     # chạy trên máy ảo của Mac, không cần Apple ID
pnpm release:ios customer driver restaurant   # cài lên iPhone đang cắm cáp
```

| Cách thử                            | Cần gì                                   | Dùng để                                           |
| ----------------------------------- | ---------------------------------------- | ------------------------------------------------- |
| Máy ảo iPhone trên Mac              | Xcode                                    | Tập demo cả 3 vai trên một màn hình, không mất gì |
| Máy ảo với dữ liệu mẫu (`--sample`) | Xcode, không cần server                  | Xem giao diện khi không có mạng                   |
| iPhone thật                         | Xcode, cáp, Apple ID miễn phí            | Demo thật, có rung, tiếng, màn hình khoá          |
| Android                             | xem [BUILD_RELEASE.md](BUILD_RELEASE.md) | Thông báo; thẻ đơn hàng nằm trong khay thông báo  |

## 1. Có mất tiền hay phải xin phép Apple không?

| Việc                             | Apple ID miễn phí | Ghi chú                                                          |
| -------------------------------- | ----------------- | ---------------------------------------------------------------- |
| Cài app lên iPhone của mình      | Được              | Tối đa **3 app cùng lúc**, chạy được **7 ngày** rồi phải cài lại |
| Live Activity, Dynamic Island    | Được              | Không phải xin duyệt                                             |
| Thông báo do app tự tạo trên máy | Được              | Cách app này đang dùng                                           |
| Thông báo đẩy từ server (APNs)   | **Không**         | Phải có tài khoản Apple Developer Program trả phí                |

Nguồn: [quyền theo loại tài khoản](https://developer.apple.com/help/account/reference/supported-capabilities-ios/),
[so sánh tài khoản](https://developer.apple.com/support/compare-memberships).

Vì vậy app không dùng APNs hay Firebase. App nằm chờ ở nền, nghe socket và cứ 5 giây hỏi server một lần, có gì mới thì tự
tạo thông báo và đổi thẻ. Người xem demo thấy giống hệt thông báo đẩy, nhưng có bốn giới hạn cần nhớ:

- **Đừng vuốt tắt hẳn app** (vuốt lên trong màn hình đa nhiệm). Tắt hẳn là hết thông báo. Chỉ về màn hình chính hoặc khoá máy.
- Để không bị iOS cho ngủ, app phát một đoạn âm thanh im lặng khi đang có việc. App Store không chấp nhận cách này.
- Nếu app chỉ phát âm thanh thì sau khoảng 30 giây ở nền, iOS âm thầm bỏ qua mọi lần đổi thẻ: thông báo vẫn tới nhưng số
  trên thẻ đứng yên. Vì vậy app dùng thêm **vị trí** khi ở nền. Hỏi quyền vị trí thì bấm **Cho phép khi dùng ứng dụng**.
  Từ chối là thẻ đứng yên như trên, mở app lại mới đổi. Vị trí này không được đọc hay gửi đi. iOS hiện dấu vị trí ở góc
  màn hình trong lúc đó.
- Muốn làm thật thì phải có tài khoản trả phí và phần gửi thông báo ở server.

## 2. Cài lên iPhone lần đầu

1. **Xcode → Settings → Accounts → dấu +**, đăng nhập Apple ID. Tự nhập mật khẩu, không đưa cho ai.
2. Cắm iPhone bằng cáp, mở khoá, bấm **Tin cậy**.
3. iPhone: **Cài đặt → Quyền riêng tư & Bảo mật → Chế độ nhà phát triển → bật**, máy khởi động lại. Mục này chỉ hiện sau khi
   đã cắm vào Mac có Xcode.
4. Điền mã Mapbox `pk.…` vào `.env` (xem [BUILD_RELEASE.md](BUILD_RELEASE.md), mục 2).
5. Chạy `pnpm release:ios customer driver restaurant`.
6. Lần đầu mở app mà báo "Nhà phát triển không được tin cậy": **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị**, chọn
   Apple ID của mình, bấm **Tin cậy**.

Muốn có app thứ tư (`super-admin`) thì xoá bớt một app, hoặc mở nó trên máy ảo. App này không có thẻ hay thông báo đơn hàng.

Nếu báo `The app identifier … is not available` là mã app đã có người dùng. Đặt mã riêng cho đúng app đó rồi chạy lại:

```bash
EATZY_IOS_ID=com.eatzy.demo pnpm release:ios driver
```

Máy sẽ nhớ mã này, lần sau chạy `pnpm release:ios driver` là đủ.

### Máy ảo trên Mac

Từ Xcode 27, app Simulator được thay bằng Device Hub:

```bash
open -a DeviceHub
```

Chọn một iPhone ở cột trái, bấm **Start**, rồi chạy `pnpm release:ios all --simulator`. Vị trí GPS đặt ở menu
**Device → Location**.

### iPad

Làm như trên (cắm cáp, Tin cậy, bật Chế độ nhà phát triển trên iPad) rồi thêm `--ipad`:

```bash
pnpm release:ios super-admin restaurant customer --ipad
```

Giới hạn 3 app tính riêng cho từng máy. iPad không có Dynamic Island. App dùng giao diện điện thoại kéo rộng; cần giao diện
màn hình lớn thì mở bản web. Máy Mac chưa có `pnpm` thì thay `pnpm release:ios` bằng `node scripts/build-ios.mjs`.

**Cài lại ngay trước ngày demo**, để không hết hạn 7 ngày giữa chừng.

## 3. Kịch bản demo

Mỗi tài khoản chỉ đăng nhập được một nơi. Đăng nhập ở máy khác là máy đang demo bị đăng xuất.

**Chuẩn bị (làm trước khi thầy xem):**

1. Mở từng app, đăng nhập, bấm **Cho phép** khi được hỏi thông báo, và **Cho phép khi dùng ứng dụng** khi được hỏi vị trí.
   Lỡ từ chối thì bật lại ở **Cài đặt → Quyền riêng tư & Bảo mật → Dịch vụ định vị → tên app**.
2. Quán bật **Open**, tài xế bật **Online**. Thẻ của hai app này hiện ngay từ lúc đó.
3. Khoá máy một lần. iOS hỏi "Allow Live Activities from …?" cho từng app: bấm **Allow**.

**Chạy:**

| Bước | Làm ở                                   | Nhìn thấy                                                       |
| ---- | --------------------------------------- | --------------------------------------------------------------- |
| 1    | Khách đặt đơn rồi về màn hình chính     | Quán nhận "New order", chuông vàng trên Dynamic Island          |
| 2    | Quán bấm **Confirm**                    | Tài xế nhận đơn mời, đồng hồ đếm ngược chạy trên Dynamic Island |
| 3    | Bấm vào Dynamic Island, tài xế nhận đơn | Khách: "Tài xế đang tới quán". Quán: "Driver found"             |
| 4    | Quán bấm **Ready**                      | Khách: "Món đã làm xong". Tài xế: "Order is ready"              |
| 5    | Tài xế lấy món, tới nơi, giao xong      | Khách nhận từng bước, thẻ kết thúc bằng "Đã giao thành công"    |

Mẹo:

- App **đang mở trước mặt** không hiện thẻ của chính nó, đó là cách của iOS. Phải về màn hình chính hoặc khoá máy.
- Một iPhone chạy được cả 3 vai, vì mỗi app là một tài khoản khác nhau.
- Bấm vào thông báo hoặc thẻ của quán là mở thẳng đơn đó, có sẵn nút Confirm.
- Nhấn giữ Dynamic Island để mở to thẻ.
- iOS chỉ hiện hai thẻ cùng lúc trên Dynamic Island. Màn hình khoá thì hiện đủ.
- Tắt chế độ Tập trung (Focus) và chế độ im lặng, nếu không thì thông báo không kêu.

### Đăng ký tài xế, quên mật khẩu, đổi ảnh

Mã xác thực gửi qua email thật, nên dùng địa chỉ mở được hộp thư ngay lúc demo. Server phải có `MAIL_USERNAME`,
`MAIL_PASSWORD` và `EATZY_PUBLIC_URL`.

| Việc            | Làm ở đâu                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------- |
| Đăng ký tài xế  | App tài xế → **Join us** → email, mã 6 số → 7 bước hồ sơ → trang chờ duyệt                     |
| Duyệt hồ sơ     | Admin → hồ sơ tài xế. Duyệt đủ giấy tờ thì trang chờ tự đổi thành **You Are Approved**         |
| Từ chối một ảnh | Admin ghi lý do. Trang chờ hiện lý do và chỗ chọn ảnh mới, chọn xong bấm **Send Again**        |
| Quên mật khẩu   | Màn hình đăng nhập của cả 4 app → **Forgot password** → mã 6 số (dùng được 15 phút)            |
| Đổi mật khẩu    | **Profile** → Change password (khách và tài xế: **Security & Privacy**)                        |
| Đổi ảnh         | Khách: nút máy ảnh ở Profile. Quán: **Store** → Change cover photo, và ảnh từng món trong Menu |

Chuẩn bị sẵn 8 ảnh trong máy cho hồ sơ tài xế, không dùng giấy tờ thật: ai có đúng địa chỉ của ảnh đều mở được.

### Hai tài xế: người đầu từ chối, người sau nhận

Server chỉ mời tài xế **đang Online và vừa gửi vị trí trong 60 giây gần nhất**, trong vòng 5 km quanh quán. Tài xế không ai
đăng nhập thì không bao giờ bị gọi. Người có đường đi tới quán ngắn hơn được mời trước.

1. Đăng nhập sẵn hai tài xế trên hai máy. App hỏi vị trí thì chọn **I understand and agree → Always Allow**.
2. Chỉ bật Online tài xế thứ nhất, chờ khoảng 30 giây, rồi khách đặt và quán bấm Confirm.
3. Tài xế thứ nhất được mời: bật Online tài xế thứ hai, rồi tài xế thứ nhất bấm từ chối.
4. Khoảng 10 đến 30 giây sau tài xế thứ hai được mời và nhận.

**Phải bấm từ chối trong 30 giây.** Không bấm gì thì server coi như đã nhận đơn.

## 4. Nối vào server nào?

- Mặc định là server chung ghi trong `.env.example`. **Hỏi người phụ trách backend trước khi đặt đơn thử.**
- Thử với backend chạy trên chính máy Mac (chỉ dành cho máy ảo): đặt `EXPO_PUBLIC_API_URL=http://localhost:8080` và
  `EXPO_PUBLIC_WS_URL=ws://localhost:8080` trong `.env`, và thêm `http://localhost:8080` vào `APP_ALLOWED_ORIGINS` của
  `eatzy-communication-service`. Thiếu dòng này thì socket bị từ chối, tài xế không gửi được vị trí nên không có đơn nào tới.

## 5. Các tuỳ chọn của `pnpm release:ios`

| Tuỳ chọn       | Khi nào dùng                                                         |
| -------------- | -------------------------------------------------------------------- |
| `--simulator`  | Cài vào máy ảo đang mở, không cần Apple ID                           |
| `--ipad`       | Cài lên iPad thay vì iPhone, dùng được cả với `--simulator`          |
| `--sample`     | Dữ liệu mẫu thay cho server                                          |
| `--clean`      | Sau khi pull mà `app.json`, `plugins/` hoặc thư viện native thay đổi |
| `--no-install` | Chỉ build                                                            |

## 6. Lỗi hay gặp

| Thấy gì                              | Làm gì                                                                                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `Xcode chưa đăng nhập Apple ID`      | Mục 2, bước 1                                                                                               |
| `Thấy 0 iPhone`                      | Cắm lại cáp, mở khoá, bấm **Tin cậy**                                                                       |
| Không cài được app thứ tư            | Tài khoản miễn phí chỉ cho 3 app. Xoá bớt một app                                                           |
| App mở lên rồi tắt ngay sau vài ngày | Đã quá 7 ngày. Cài lại                                                                                      |
| Không có thẻ                         | **Cài đặt → tên app → Hoạt động trực tiếp** phải bật. Quán phải Open, tài xế phải Online, khách phải có đơn |
| Không có thông báo                   | App đã bị tắt hẳn, hoặc chưa cho phép thông báo                                                             |
| `pod: command not found`             | `brew install cocoapods`                                                                                    |

## 7. Code nằm ở đâu

| Phần                                   | Chỗ                                                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Thẻ và thông báo ở máy (Swift, Kotlin) | `packages/app-ui/modules/live-order/`                                                                             |
| So sánh cũ/mới, quyết định báo gì      | `packages/app-ui/src/order-live/`                                                                                 |
| Nội dung cho từng vai                  | `apps/customer/src/features/orders/live/`, `apps/driver/src/features/live/`, `apps/restaurant/src/features/live/` |
| Thêm phần thẻ vào project Xcode        | `packages/app-ui/plugins/withLiveOrder.cjs`                                                                       |
