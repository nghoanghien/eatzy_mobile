# Restaurant technical notes

## Commands

Run these commands from the workspace root:

```sh
pnpm --filter restaurant verify
pnpm --filter restaurant exec expo start --dev-client --localhost --port 8083 --max-workers 2
```

`verify` runs `check-types` followed by `test`, stops on failure and returns a nonzero exit code. It validates TypeScript and Node tests; it does not build or test Android, iOS, or a connected backend. Tests include the owner-scoped mock journey in `src/services/restaurant-api/__tests__/acceptance.test.ts`.

Metro serves JavaScript. Android also needs an installed, compatible native app and a running device/emulator. For a USB-connected Android runtime, forward port 8083 with `adb reverse tcp:8083 tcp:8083`. Changes to native dependencies or configuration require a compatible native rebuild; starting Metro alone does not create an APK.

## Data boundary

Restaurant composes `createRestaurantApi`, `RestaurantSession` and the HTTP transport from `@repo/api/restaurant`. Wire DTOs and runtime checks live in `@repo/types/restaurant-contract/*`; stateful mock data and routing live in `@repo/mock/restaurant`. App-local service and mock files are compatibility re-exports. Screens and hooks call the composed API; the mock transport is selected explicitly, not as a fallback after a network failure. Each runtime owns its session and mock instance.

The HTTP contract follows the web source at `feat/enrich-mock-data-and-report-fix`, revision `7b11bdc1df4919cb15aec9955dd6260a89be0cf7`. To compare DTO declarations and captured wrapper requests with an available web checkout, run:

```sh
pnpm --filter restaurant compare:web -- <web-checkout> [ref]
```

This command reads the selected Git revision, substitutes an HTTP recorder and performs no network requests. It checks wrapper requests and DTO declarations; it does not establish that a running backend accepts them.

- `EXPO_PUBLIC_ENABLE_MOCK=true` or `1` selects the in-memory mock.
- `false` or `0` selects HTTP and requires `EXPO_PUBLIC_API_URL` pointing to the Gateway origin/base. Facade paths already contain `/api/v1`; do not append that prefix again.
- With no explicit mock value, development defaults to mock; other builds require an API URL.
- Auth uses `POST /auth/login`, `GET /auth/account`, `GET /auth/refresh` and `POST /auth/logout` under `/api/v1`. HTTP refresh uses cookies with `credentials: include`. Access tokens stay in the session object; public snapshots contain epoch/status/user.
- Changing identity aborts in-flight session requests, clears the Restaurant query cache and changes the epoch used by private query keys. Private queries opt out of persistence. Mutations are not queued for offline replay.
- Events trigger HTTP reconciliation. When a real event transport is unavailable, the coordinator uses HTTP polling; the current real-mode event adapter does not implement native STOMP/SockJS.

## Endpoint-specific shapes

- Order rejection sends `PATCH /orders/{id}/restaurant/reject` with `{ cancellationReason }` in the body. Owner order listing forwards `filter`, `page` and `size`.
- Owner menu reads use `/restaurants/my-restaurant/menu`. This response has option groups with `name/minChoices/maxChoices/menuOptions`, including `isAvailable`. Dish endpoints return a different shape: `title/required/minSelect/maxSelect/options`, with option `price`. Decoders map these separately into the editor model. Dish responses do not carry option availability; the menu read supplies that field.
- Dish writes serialize group `name` and restaurant/category relations and IDs. Category creation sends `id: 0` as the web mapper does.
- Store detail preserves the five raw star counts; it has no raw `reviewCount` field. Open/close mutation responses may omit `status`; the UI reconciles with a fresh owner detail read.
- Owner reviews use `/reviews/my-restaurant` without query parameters. The wrapper provides no paging parameters, so the UI shows the returned batch and does not invent a next-page request. Review summary includes `recentReviews` and numeric `averageResponseTime`.
- The reference branch has no REST inbox wrapper. The inbox screen is unavailable and does not issue inbox REST calls. Mock-only inbox routes remain for event simulation and diagnostic tests, not as a verified backend contract.
- Profile is currently a read-only screen. The web profile consumer uses `PUT /users`; this mobile screen does not implement that mutation.

## Reports and wallet

Report `full`, `revenue` and `orders` endpoints receive `startDate`/`endDate`; `menu` and `reviews` do not receive dates. Calendar inputs use Vietnam time (UTC+7), with inclusive day boundaries. Numeric report metrics are nonnullable in the web DTOs; order-report `deliveredTime` permits null. Mock order GMV counts `DELIVERED` + `PAID` within the creation period and remains separate from settlement snapshots. Mock financial calculations are synthetic and do not establish backend accounting rules.

The CSV generator requests `/restaurants/reports/orders`, rejects periods over 31 days, more than 500 rows, duplicate IDs and rows outside the selected period. It emits UTF-8 BOM content with quoted cells, CRLF rows and formula protection. The native UI currently previews and shares this **text**, not a `.csv` attachment. File creation/sharing requires native file capabilities not declared by this app.

Wallet reads use `/wallets/my-wallet` and `/wallet-transactions/my-transactions`. The wallet DTO has nested `user: { id, email, name }`; ledger entries have nested `wallet.user: { id, name }` with a string name. Page numbering starts at 1. Only `filter`, `page`, `size` and `sort` are sent to the ledger endpoint. Search and ID inputs become `description ~ '*text*'` and `id ~ 'digits'`, OR-ed within the selected filter, as in the web hook. Quotes, backslashes and control characters in search are rejected because no filter escaping contract is established. Display direction follows the signed amount; type groups are used for type filtering. Balance comes from the wallet endpoint rather than a sum of visible ledger rows. No deposit, withdrawal or arbitrary balance mutation is exposed.

## Mock diagnostics

Development mock builds expose `globalThis.__EATZY_RESTAURANT_DEV__` for explicit test scenarios: `traffic`, `clearTrace`, `fault`, `expireAccess`, `revoke`, `newOrder`, `newReview`, `settleOrder`, `driver`, `system`, `repeat` and `connection`. These controls are not rendered in product flows. `traffic()` exposes method/path only; faults do not expose arbitrary response bodies or credentials. Mock reset/reload discards in-memory state. Separate app runtimes do not share this mock database.

Mock acceptance does not validate real cookie persistence, backend role/ownership enforcement, field permissions, settlement formulas, upload, STOMP/SockJS compatibility or device persistence. Those require integration against the actual services and compatible native builds. Emulator checks also do not establish physical haptics, battery use, production performance or iOS behavior.
