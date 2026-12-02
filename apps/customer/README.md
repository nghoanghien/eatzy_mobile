# Eatzy Customer (Mobile)

Ứng dụng di động dành cho khách hàng của nền tảng giao đồ ăn Eatzy, xây dựng bằng React Native và Expo Router.

## Run

```bash
pnpm dev:customer          # from eatzy_mobile/ (dev client on :8081)
pnpm --filter customer check-types
```

### Mock vs real backend

`EXPO_PUBLIC_ENABLE_MOCK` (see `.env.example`) switches the shared `@repo/api` mock adapter:

| value   | behaviour                                              |
| ------- | ------------------------------------------------------ |
| `true`  | every request is answered by `@repo/mock` fixtures     |
| `false` | requests go to `EXPO_PUBLIC_API_URL` (axios + refresh) |

Screens never know which one is active — switch the flag and the same code runs against the real backend.
Maps/geocoding need `EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN`.

## Route structure (Expo Router — tương đương cách tổ chức file-based routing trên Web)

Vì nhóm quen phát triển ứng dụng web với Next.js App Router, cấu trúc định tuyến của Expo Router được tổ chức theo nhóm route quen thuộc:

| Mô hình Web (App Router)                    | Mobile (`app/`)                                |
| ------------------------------------------- | ---------------------------------------------- |
| `(public)/login, register, forgot-password` | `(public)/login, register, forgot-password`    |
| `(protected)/(normal)/layout.tsx`           | `(protected)/(normal)/_layout.tsx` (shell)     |
| `(normal)/home`                             | `(normal)/home.tsx`                            |
| `(normal)/restaurants/[slug]`               | `(normal)/restaurants/[slug].tsx`              |
| `(normal)/favorites`                        | `(normal)/favorites.tsx`                       |
| `(normal)/order-history`                    | `(normal)/order-history.tsx`                   |
| `(normal)/orders/[id]/review`               | `(normal)/orders/[id]/review.tsx`              |
| `(normal)/profile`                          | `(normal)/profile.tsx`                         |
| `(normal)/messages`                         | `(normal)/messages.tsx`                        |
| `(protected)/checkout`                      | `(protected)/checkout.tsx`                     |

## Source layout

```
src/
├─ features/<feature>/{components,hooks,data}   modular feature slices
├─ components/                                  DynamicIslandToast facade, AppModal, GreenSheet, EmptyState
├─ store/                                       uiStore, searchStore, deliveryLocationStore (zustand)
├─ shared/{config,events}                       mapbox token, typed event bus
└─ hooks/                                       useMobileBackHandler (Android back for overlays)
```

## Ghi chú đối chiếu công nghệ (Web → React Native)

Tóm tắt nhanh các thư viện/cơ chế tương ứng trên Mobile so với các công cụ Web quen thuộc:

| Khái niệm Web quen thuộc                 | Giải pháp tương ứng trên Mobile                      |
| ---------------------------------------- | ---------------------------------------------------- |
| `next/navigation`                        | `expo-router`                                        |
| URL query (`?q=`) for search             | `searchStore` (no URL bar on native)                 |
| `window.dispatchEvent(CustomEvent)`      | `appEvents` bus / `uiStore` flags                    |
| Web toast libraries                      | `sonner-native` / custom island toast                |
| `framer-motion`                          | `moti` / `react-native-reanimated`                   |
| Mapbox GL JS                             | `@rnmapbox/maps` (centre-pin picker, tracking map)   |
| Pull-to-refresh component                | `RefreshControl`                                     |
| `IntersectionObserver` scroll-spy        | `onScroll` + section `onLayout` offsets              |
| Multi-column editorial grids             | Phone-sized compositions (`search/components/layouts`) |
