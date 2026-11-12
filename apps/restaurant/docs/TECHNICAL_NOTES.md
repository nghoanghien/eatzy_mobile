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

Restaurant uses `src/services/restaurant-api` for its own session, transport, DTO validation and API facade. Screens call the facade, not fixture arrays or a shared HTTP singleton. The mock transport dispatches through `src/mocks/server.ts`; it is selected explicitly, not as a fallback after a network failure.

- `EXPO_PUBLIC_ENABLE_MOCK=true` or `1` selects the in-memory mock.
- `false` or `0` selects HTTP and requires `EXPO_PUBLIC_API_URL` pointing to the Gateway origin/base. Facade paths already contain `/api/v1`; do not append that prefix again.
- With no explicit mock value, development defaults to mock; other builds require an API URL.
- Auth uses `POST /auth/login`, `GET /auth/account`, `GET /auth/refresh` and `POST /auth/logout` under `/api/v1`. HTTP refresh uses cookies with `credentials: include`. Access tokens stay in the session object; public snapshots contain epoch/status/user.
- Changing identity aborts in-flight session requests, clears the Restaurant query cache and changes the epoch used by private query keys. Private queries opt out of persistence. Mutations are not queued for offline replay.
- Events trigger HTTP reconciliation. When a real event transport is unavailable, the coordinator uses HTTP polling; the current real-mode event adapter does not implement native STOMP/SockJS.

## Reports and wallet

Report `full`, `revenue` and `orders` endpoints receive `startDate`/`endDate`; `menu` and `reviews` do not receive dates. Calendar inputs use Vietnam time (UTC+7), with inclusive day boundaries. Order GMV counts `DELIVERED` + `PAID` within the creation period. It is separate from restaurant settlement snapshots. Unknown statuses/payment methods and missing metrics remain visible as returned or unavailable.

The CSV generator requests `/restaurants/reports/orders`, rejects periods over 31 days, more than 500 rows, duplicate IDs and rows outside the selected period. It emits UTF-8 BOM content with quoted cells, CRLF rows and formula protection. The native UI currently previews and shares this **text**, not a `.csv` attachment. File creation/sharing requires native file capabilities not declared by this app.

Wallet reads use `/wallets/my-wallet` and `/wallet-transactions/my-transactions`. The wallet DTO has `userId`; ledger entries have nested `wallet.user`, whose name may be null. Page numbering starts at 1. Search text is separate from filter DSL; exact transaction ID and search are OR-ed inside the selected filter and owner scope. Display direction follows the shared credit/debit type groups, while details preserve the raw amount. Balance comes from the wallet endpoint rather than a sum of visible ledger rows. No deposit, withdrawal or arbitrary balance mutation is exposed.

## Mock diagnostics

Development mock builds expose `globalThis.__EATZY_RESTAURANT_DEV__` for explicit test scenarios: `traffic`, `clearTrace`, `fault`, `expireAccess`, `revoke`, `newOrder`, `newReview`, `settleOrder`, `driver`, `system`, `repeat` and `connection`. These controls are not rendered in product flows. `traffic()` exposes method/path only; faults do not expose arbitrary response bodies or credentials. Mock reset/reload discards in-memory state. Separate app runtimes do not share this mock database.

Mock acceptance does not validate real cookie persistence, backend role/ownership enforcement, field permissions, settlement formulas, upload, STOMP/SockJS compatibility or device persistence. Those require integration against the actual services and compatible native builds. Emulator checks also do not establish physical haptics, battery use, production performance or iOS behavior.
