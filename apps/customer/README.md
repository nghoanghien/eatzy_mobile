# Eatzy Customer (mobile)

React Native / Expo Router port of `eatzy_frontend/apps/customer`. Every screen, hook and API call maps 1:1 to the web app; only the platform layer changes.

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

## Route map (Expo Router ↔ Next.js App Router)

| Web (`src/app`)                           | Mobile (`app/`)                                |
| ----------------------------------------- | ---------------------------------------------- |
| `(public)/login, register, forgot-password` | `(public)/login, register, forgot-password`    |
| `(protected)/(normal)/layout.tsx`         | `(protected)/(normal)/_layout.tsx` (shell)     |
| `(normal)/home`                           | `(normal)/home.tsx`                            |
| `(normal)/restaurants/[slug]`             | `(normal)/restaurants/[slug].tsx`              |
| `(normal)/favorites`                      | `(normal)/favorites.tsx`                       |
| `(normal)/order-history`                  | `(normal)/order-history.tsx`                   |
| `(normal)/orders/[id]/review`             | `(normal)/orders/[id]/review.tsx`              |
| `(normal)/profile`                        | `(normal)/profile.tsx`                         |
| `(normal)/messages`                       | `(normal)/messages.tsx`                        |
| `(protected)/checkout`                    | `(protected)/checkout.tsx`                     |

## Source layout

```
src/
├─ features/<feature>/{components,hooks,data}   same slices as the web app
├─ components/                                  DynamicIslandToast facade, AppModal, GreenSheet, EmptyState
├─ store/                                       uiStore, searchStore, deliveryLocationStore (zustand)
├─ shared/{config,events}                       mapbox token, typed event bus (replaces window events)
└─ hooks/                                       useMobileBackHandler (Android back for overlays)
```

## Web → native substitutions

| Web                                      | Mobile                                               |
| ---------------------------------------- | ---------------------------------------------------- |
| `next/navigation`                        | `expo-router`                                        |
| URL query (`?q=`) for search             | `searchStore` (no URL bar on native)                 |
| `window.dispatchEvent(CustomEvent)`      | `appEvents` bus / `uiStore` flags                    |
| `sileo` toasts                           | `sonner-native` behind the same `sileo` API          |
| framer-motion                            | `moti` / `react-native-reanimated`                   |
| Mapbox GL JS                             | `@rnmapbox/maps` (centre-pin picker, tracking map)   |
| `PullToRefresh`                          | `RefreshControl`                                     |
| `IntersectionObserver` scroll-spy        | `onScroll` + section `onLayout` offsets              |
| 14 editorial magazine layouts            | 4 phone-sized compositions (`search/components/layouts`) |
