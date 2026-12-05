# CrewLine Supplier Sync

A React dashboard and TypeScript API for importing the Brightline catalogue, placing orders with a mock supplier, and tracking supplier status updates.

## Run locally

Use Node.js 26, npm, and a running MongoDB instance. From the repository root, start the API in PowerShell:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
npm run dev
```

Set `MONGODB_URI` and `WEBHOOK_SECRET` in `backend/.env` before starting the API. The defaults use MongoDB on port 27017, the API on port 5000, and the dashboard on port 5173. Set `CLIENT_URL` if you serve the dashboard from a different origin. Set the frontend's `VITE_API_URL` before starting Vite if you change the API URL. Include `/api` in that value.

To reproduce the brief's webhook example, use its fictional B3 test secret for `WEBHOOK_SECRET` and sign the exact JSON bytes you send. Keep environment files out of Git.

In a second terminal at the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`, select `backend/supplier_catalogue.xlsx`, and choose **Upload Catalogue**. The dashboard refreshes after import and displays created, updated, and skipped counts, plus a row number, SKU when present, and reason for each skipped record. Uploading the same file again updates matching SKUs without adding duplicate products.

## API

| Method and path | Behavior |
| --- | --- |
| `GET /api/health` | Returns API health. |
| `GET /api/products` | Lists imported products. |
| `POST /api/products/import` | Accepts a multipart XLSX or CSV file in `file` and returns the import report. |
| `GET /api/orders` | Lists recent orders and their status. |
| `POST /api/orders` | Accepts `{ "sku": "BLS-1001", "qty": 2 }` and requires the `Idempotency-Key` header. Reusing a key with the same normalized SKU and quantity returns the existing order. A conflicting request returns HTTP 409. |
| `POST /api/webhooks/supplier` | Accepts an `order.status_changed` event with `event_id`, `order_id`, `status`, and `timestamp`. `order_id` is the supplier order ID. Send a hex HMAC-SHA256 signature of the exact body bytes in `X-Brightline-Signature`. Repeated event IDs receive HTTP 200 without another status update. |

## Design and limitations

- Express routes handle HTTP and delegate to catalogue and order services. MongoDB unique indexes enforce uniqueness for product SKU, order idempotency key, and webhook event ID.
- The mock supplier simulates a 30% failure rate. The API checks imported stock and attempts the mock submission up to three times. Imported stock is a snapshot and does not reserve supplier inventory.
- The dashboard refreshes on demand and after a successful catalogue upload. Webhook updates become visible on the next dashboard refresh.
- Webhook event registration and order updates are separate writes. A process or database failure between them can require manual reconciliation. The demo also applies statuses in arrival order. A production integration would need atomic event application and the supplier's event ordering rules.

## With more time

I would make webhook deduplication and order updates a single atomic operation, add a reconciliation job for missed or out-of-order updates, and confirm how Brightline handles order references and timeouts before replacing the mock supplier.

## Automated checks

Run these commands from the repository root:

```powershell
npm --prefix backend test
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017'
npm --prefix backend test
npm --prefix backend run build
npm --prefix frontend run build
npm --prefix frontend run lint
```

The first test run checks HMAC verification and `.xlsx` catalogue import against `backend/supplier_catalogue.xlsx`. Setting `TEST_MONGODB_URI` also runs HTTP integration tests for CSV and XLSX reimport, conflicting idempotency keys, and duplicate webhooks. These tests use a randomly named database, drop it on completion, and stub the mock supplier response for repeatability.

## B1 update note

After receiving the supplied `supplier_catalogue.xlsx` file, only the B1 catalogue import task was updated:

- Replaced the temporary hand-transcribed CSV files with the supplied `backend/supplier_catalogue.xlsx`.
- Updated B1 (`catalogueService`, `productRoutes`, `productController`, and `CatalogueUpload`) to parse `.xlsx` workbooks with `exceljs` while retaining `.csv` support, handling the supplied file's whitespace-padded SKU (`BLS-1004`), lowercase SKU (`bls-1009`), duplicate SKU (`BLS-1002`), formatted price (`1,249.00`), zero stock (`BLS-1003`), and invalid rows (`POA` price, missing SKU, negative stock, missing stock).
- Added automated tests against `backend/supplier_catalogue.xlsx`.
- Left the rest of the submission unchanged.

## Part A and AI use

The [Part A answers](part-a.md) cover Brightline's order flow, five questions for the supplier, and reconciliation after an order timeout. ChatGPT assisted with assessment interpretation, implementation guidance, and the initial checklist. Codex assisted with replay and CSV regression tests, the setup and API documentation, and the Part A draft.
