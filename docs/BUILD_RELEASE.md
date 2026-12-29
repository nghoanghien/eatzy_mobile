# Build và cài 4 app bản release (Android)

Làm theo tài liệu này từ một bản `main` mới pull về là ra được 4 app release giống nhau trên mọi máy.
Lỗi lúc cài hoặc lúc chạy Metro thì xem thêm [ANDROID_BUILD_AND_INSTALL.md](troubleshooting/ANDROID_BUILD_AND_INSTALL.md).

## Tóm tắt

```powershell
pnpm install                    # 1. cài thư viện
Copy-Item .env.example .env     # 2. tạo .env, rồi điền mã Mapbox (xem mục 2)
pnpm release:android all        # 3. build cả 4 app và cài lên điện thoại đang cắm
```

Build một app thôi: `pnpm release:android customer` (hoặc `driver`, `restaurant`, `super-admin`).
File APK nằm trong thư mục `apk/` ở gốc repo.

## 1. Cần cài sẵn

| Thứ            | Bản                             | Ghi chú                                                                                              |
| -------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Node.js        | 20.11 trở lên                   | Đã build bằng 26.14                                                                                  |
| pnpm           | 10.21.0                         | `npm i -g pnpm@10.21.0`. Không dùng `npm install` hay `yarn`, sẽ mất các bản vá trong `patches/`     |
| JDK            | **17**                          | Không dùng 21. Máy có nhiều JDK thì lệnh build tự tìm bản 17; nếu không thấy, đặt biến `JAVA17_HOME` |
| Android Studio | bất kỳ                          | Để có Android SDK. Không cần mở Android Studio khi build                                             |
| Android SDK    | Platform 35, Build-Tools 35.0.0 | Android Studio → SDK Manager                                                                         |
| NDK            | 26.1.10909125                   | SDK Manager → SDK Tools → bật _Show Package Details_                                                 |
| CMake          | 3.22.1                          | Cùng chỗ với NDK                                                                                     |

- Nên có **8 GB RAM trở lên** và **khoảng 25 GB ổ đĩa trống**: repo sau khi build đủ 4 app nặng 7 GB, thư viện Gradle tải
  về 7 GB, NDK 2 GB, còn lại là Android Studio và SDK.
- Lần build đầu tiên cần mạng để tải Gradle và thư viện Android.
- **Lần đầu mất khoảng 45 phút cho cả 4 app** (9–12 phút mỗi app, đo trên máy 8 GB RAM đã tải sẵn thư viện Gradle), máy mới
  cộng thêm thời gian tải. Những lần sau chỉ vài phút mỗi app. Màn hình đứng lâu ở `buildCMakeRelWithDebInfo` là bình thường.
- Không cần mã bí mật `sk.` của Mapbox: Mapbox đã cho tải thư viện Android mà không cần đăng nhập.

**Windows: để repo ở đường dẫn ngắn**, ví dụ `C:\src\eatzy_mobile`. Windows giới hạn đường dẫn 260 ký tự, repo nằm sâu quá
sẽ báo `Filename longer than 260 characters` hoặc `ninja: error: ... No such file or directory`. Cũng tránh thư mục có dấu
tiếng Việt hay khoảng trắng.

## 2. File `.env`

`.env` không nằm trong repo. Chép từ `.env.example`, các dòng đã đúng sẵn cho bản release, **chỉ cần điền mã Mapbox**:

| Biến                                        | Giá trị                                                    |
| ------------------------------------------- | ---------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL` | Giữ nguyên như `.env.example`                              |
| `EXPO_PUBLIC_ENABLE_MOCK`                   | `false`. Để `true` là app chạy dữ liệu giả                 |
| `EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN`           | Mã công khai `pk.…`, **hỏi chủ repo**. Không dùng mã `sk.` |

- Mã Mapbox này **không được đặt giới hạn tên miền** trên trang Mapbox. App điện thoại không gọi từ trang web nào nên sẽ bị
  từ chối.
- Không có mã thật thì app vẫn mở được nhưng không có bản đồ, tìm địa chỉ và đường đi. Vì vậy lệnh build sẽ dừng lại và báo.
- Đừng commit `.env`, cũng đừng dán mã vào tài liệu hay tin nhắn công khai.

## 3. Build và cài

1. Trên điện thoại: bật _Tuỳ chọn nhà phát triển_ → _Gỡ lỗi USB_, cắm cáp, bấm _Cho phép_ khi được hỏi.
2. Chạy `pnpm release:android all`.
3. Nếu Google Play Protect hỏi gửi app đi quét, chọn **Không gửi** rồi cài tiếp.

Các tuỳ chọn:

| Lệnh                                     | Khi nào dùng                                                            |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm release:android driver restaurant` | Build vài app                                                           |
| `… --no-install`                         | Chỉ tạo APK, không cài                                                  |
| `… --demo`                               | Bản demo chỉ có dữ liệu mẫu, cài cạnh app thật (xem mục 7)              |
| `… --clean`                              | Sau khi pull về mà `app.json`, `plugins/` hoặc thư viện native thay đổi |
| `… --arch=x86_64`                        | Cài lên máy ảo. Mặc định là `arm64-v8a`, đúng cho điện thoại đời mới    |
| `… --arch=armeabi-v7a`                   | Điện thoại cũ 32-bit (báo `INSTALL_FAILED_NO_MATCHING_ABIS`)            |

Gửi APK cho người khác cũng được: chép file trong `apk/` qua điện thoại rồi mở lên cài.

| App         | Tên gói                | Đường link mở app      |
| ----------- | ---------------------- | ---------------------- |
| customer    | `com.eatzy.customer`   | `eatzy-customer://`    |
| driver      | `com.eatzy.driver`     | `eatzy-driver://`      |
| restaurant  | `com.eatzy.restaurant` | `eatzy-restaurant://`  |
| super-admin | `com.eatzy.superadmin` | `eatzy-super-admin://` |

## 4. Mỗi lần pull code mới

```powershell
git pull
pnpm install
pnpm release:android all
```

Nếu lần pull đó có đổi `app.json`, `apps/*/plugins/`, `packages/app-ui/modules/` hoặc thêm thư viện native thì thêm `--clean`.
Không chắc thì cứ thêm, chỉ lâu hơn chứ không hại gì: `android/` là thư mục tự sinh, **đừng sửa tay trong đó**.

**Máy đã từng build theo cách cũ** (đã có sẵn thư mục `apps/*/android`): lần đầu dùng lệnh này hãy thêm `--clean`, để thư mục
đó được tạo lại giống các máy khác.

## 5. Lưu ý quan trọng

- **App release nối thẳng vào server đang chạy.** Đừng đặt đơn, nhận đơn, khoá tài khoản hay xoá dữ liệu để thử khi chưa hỏi
  người phụ trách backend.
- **Mỗi tài khoản chỉ đăng nhập được một nơi.** Đăng nhập ở máy khác thì máy đang dùng bị đăng xuất.
- **Đừng chạy việc nặng khác khi đang build** trên máy 8 GB RAM (kiểm tra kiểu, test, máy ảo). Build từng app một, lệnh `all` đã
  tự làm vậy.
- **Chữ ký:** cả 4 app đang ký bằng khoá debug chung của mẫu Expo, nên APK build ở máy nào cũng cài đè lên nhau được. Khoá này
  chỉ để thử trong nhóm, **chưa dùng để đưa lên Google Play được**.
- **Expo Go không chạy được** các app này, vì có thư viện native riêng (MMKV, Mapbox, tiếng bấm, kính mờ).

- **Quán hay món hiện nền đen my.Eatzy** là do server chưa có ảnh cho quán, món đó, không phải app lỗi. Chủ quán tự
  đổi được: ảnh bìa ở tab **Store**, ảnh món ở tab **Menu**.
- **Đổi ảnh, quên hoặc đổi mật khẩu, tự đăng ký tài xế** cần server có các API này (bảng API trong
  `docs/FRONTEND_MOBILE_HANDOFF.md` của `eatzy_microservices`). App mới nối vào server cũ thì các nút đó báo lỗi.

## 6. Lệnh build làm gì

`scripts/build-release.mjs` gom lại những thứ trước đây phải tự nhớ, để máy nào cũng ra kết quả như nhau:

1. Kiểm tra `.env`, tìm JDK 17 và Android SDK.
2. Tạo `apps/<app>/android` bằng `expo prebuild` nếu chưa có.
3. Đưa các biến `EXPO_PUBLIC_*` ở `.env` gốc vào lúc build. Gradle không tự đọc file này.
4. Xoá bộ nhớ đệm của Metro khi `.env` đổi. Nếu không, app có thể vẫn dính mã cũ.
5. Để phần build C++ vào thư mục tên ngắn trong `node_modules`, tránh lỗi 260 ký tự.
6. Bắt các thư viện sinh mã C++ xong rồi mới build phần C++ của app. Thiếu bước này thì bản mới clone về báo
   `add_subdirectory given source ... is not an existing directory`.
7. Giới hạn bộ nhớ và chỉ build cho một loại chip để máy 8 GB chạy nổi.
8. Chép APK ra `apk/` và cài bằng `adb install -r` (giữ nguyên đăng nhập).

## 7. Bản demo để thử những chỗ cần có dữ liệu

```powershell
pnpm release:android customer driver restaurant --demo
```

Lệnh này cài thêm **Demo Customer**, **Demo Driver**, **Demo Restaurant** (và **Demo Admin** nếu build `super-admin`) cạnh app
thật. App demo có tên gói riêng (`….demo`), chỉ dùng dữ liệu mẫu trong máy và **không gọi được tới server**, nên đặt đơn, hủy đơn,
nhận đơn, nhắn tin thoải mái. Tắt hẳn app rồi mở lại là dữ liệu về như ban đầu.

| App             | Có gì để thử                                                                                                                                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Demo Customer   | Có sẵn một đơn đang chờ nhận (thử hủy đơn, kéo bảng đơn hàng) và hai đơn đã có tài xế. Đặt đơn mới từ giỏ hàng: khoảng 12 giây quán nhận, 27 giây có tài xế, hơn 2 phút thì giao xong. Nhắn tin cho tài xế sẽ được trả lời sau vài giây. |
| Demo Driver     | Bật trực tuyến, khoảng 9 giây sau có đơn mời. Nhận đơn, chờ 12 giây cho quán làm món rồi đi hết các bước. Giao xong thì 14 giây sau có đơn khác.                                                                                         |
| Demo Restaurant | Mở lên có sẵn 5 đơn trong bếp. Đơn mới tới sau 25 giây, rồi cứ 75 giây một đơn (tối đa 4 đơn chờ). Nhận đơn và bấm xong món thì tài xế tự tới lấy.                                                                                       |

## 8. Biểu tượng app

Hình vẽ nằm ở `apps/<app>/assets/icon/icon.svg`. Sửa xong thì chạy `node scripts/app-icons.mjs` để tạo lại các file PNG (dùng Edge
hoặc Chrome có sẵn trên máy), rồi build với `--clean`.

## 9. Lỗi hay gặp

| Thấy gì                                               | Làm gì                                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `java.lang.OutOfMemoryError: Java heap space`         | Tắt bớt chương trình rồi chạy lại đúng lệnh đó. Phần đã xong được giữ lại nên lần sau nhẹ hơn |
| `Filename longer than 260 characters`, `ninja: error` | Dời repo ra đường dẫn ngắn hơn, chạy lại `pnpm install` và thêm `--clean`                     |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE`                  | Máy đang có bản ký bằng khoá khác: `adb uninstall <tên gói>` rồi cài lại. Phải đăng nhập lại  |
| `INSTALL_FAILED_NO_MATCHING_ABIS`                     | Sai loại chip, xem `--arch` ở mục 3                                                           |
| `Có 0 điện thoại đang nối`                            | Kiểm tra cáp, bật gỡ lỗi USB, bấm _Cho phép_ trên điện thoại                                  |
| Bản đồ trống hoặc báo không mở được                   | Mã Mapbox sai, hoặc mã có đặt giới hạn tên miền                                               |
| Báo sai bản `sdk`, `NDK not configured`               | Cài đúng bản NDK, CMake trong bảng ở mục 1                                                    |

## 10. iPhone

Cần máy Mac và Xcode; Windows không build được.

```bash
pnpm install
pnpm release:ios all --simulator   # máy ảo
pnpm release:ios customer          # iPhone đang cắm cáp
```

Cách cài lên iPhone, giới hạn của Apple ID miễn phí và kịch bản demo thông báo, Live Activity, Dynamic Island:
[IPHONE_DEMO.md](IPHONE_DEMO.md).
