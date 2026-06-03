# REWEAR API (Backend)

Backend REST API cho nền tảng **REWEAR** — thuê & chia sẻ thời trang bền vững.

## Công nghệ

- Node.js + Express.js 5
- PostgreSQL (Prisma ORM) — tương thích **Supabase Database**
- JWT + bcrypt
- Multer (upload CCCD; bộ nhớ → **Supabase Storage** hoặc `uploads/kyc/`)
- `@supabase/supabase-js` (tùy chọn, khi cấu hình Storage)
- Zod (validation)
- dotenv

## Cấu trúc thư mục

```
backend/
  prisma/
    schema.prisma
    seed.js
  src/
    config/
    controllers/
    middlewares/
    routes/
    services/
    utils/
    validators/
    app.js
    server.js
  uploads/          (tự tạo khi chạy: kyc/, có thể thêm products/)
  .env.example
```

## Cài đặt

```bash
cd backend
npm install
```

Tạo file `.env` từ `.env.example` và chỉnh `DATABASE_URL`, `JWT_SECRET`, `PORT`, `FRONTEND_URL` (hoặc `ALLOWED_ORIGINS`) cho CORS khi deploy.

**Supabase Database:** Settings → Database → copy URI PostgreSQL. Với **connection pooler** (port 6543), `prisma migrate` có thể cần URL trực tiếp port **5432** — xem gợi ý trong `.env.example` (thêm `directUrl` trong `schema.prisma` nếu dùng pooler cho migrate).

**Lưu ý:** Lệnh Prisma cần `DATABASE_URL` (PowerShell):

```powershell
$env:DATABASE_URL="postgresql://postgres:password@localhost:5432/rewear"
npx prisma migrate dev --name init
npx prisma db seed
```

Hoặc đặt trực tiếp trong file `.env` rồi chạy:

```bash
npx prisma migrate dev --name init
npm run prisma:seed
```

Nếu chỉ muốn đồng bộ schema nhanh (không cần file migration):

```bash
npx prisma db push
npx prisma db seed
```

## Chạy server

```bash
npm run dev
# hoặc
npm start
```

Mặc định: `http://localhost:5000` — kiểm tra `GET /api/health`.

## Định dạng response

Thành công:

```json
{ "success": true, "data": { } }
```

Lỗi:

```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }
```

## Tài khoản seed

| Vai trò | Email            | Mật khẩu   |
|--------|------------------|------------|
| Admin  | admin@rewear.vn  | Admin123!  |
| User   | user@rewear.vn   | User123!   |

User mẫu đã gắn gói **GO** để test subscription / swap.

## Endpoints chính

**Auth**

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (JWT)

**Users**

- `GET /api/users/me`
- `PUT /api/users/me`
- `GET /api/users/me/subscription`

**Products**

- `GET /api/products` — query: `occasion`, `weather`, `brand`, `size`, `category`, `available=true|false`
- `GET /api/products/:id`
- `GET /api/products/:id/hygiene`

**Filters**

- `GET /api/filters/options`

**Size Assistant (rule-based)**

- `POST /api/size-assistant/recommend`

**Plans & subscription**

- `GET /api/plans`
- `POST /api/subscriptions/subscribe` — `{ "planId": 1 }`
- `PUT /api/subscriptions/cancel`

**Orders**

- `POST /api/orders`
- `GET /api/orders/me`
- `GET /api/orders/:id`

**Swaps**

- `POST /api/swaps`
- `GET /api/swaps/me`

**Stations**

- `GET /api/stations`
- `GET /api/stations/nearby?district=CauGiay` (hoặc tên có dấu sau khi encode)

**KYC**

- `POST /api/kyc/upload` — `multipart/form-data`, fields: `front`, `back`
- `GET /api/kyc/status`

**Dashboard**

- `GET /api/dashboard/me`

**Admin** (`Authorization: Bearer <token admin>`)

- `POST /api/admin/products` · `PUT /api/admin/products/:id` · `DELETE /api/admin/products/:id`
- `POST /api/admin/products/:id/hygiene`
- `PUT /api/admin/orders/:id/status`
- `GET /api/admin/swaps` · `PUT /api/admin/swaps/:id/status`
- `POST /api/admin/stations` · `PUT /api/admin/stations/:id` · `DELETE /api/admin/stations/:id`
- `GET /api/admin/kyc` · `PUT /api/admin/kyc/:userId/approve` · `PUT /api/admin/kyc/:userId/reject`

## Gợi ý test nhanh (curl)

```bash
# Login admin
curl -s -X POST http://localhost:5000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@rewear.vn\",\"password\":\"Admin123!\"}"
```

Lấy `token` từ `data.token`, dùng header:

`Authorization: Bearer <token>`

## CORS (frontend Vercel / local)

- **Development:** không cần cấu hình → CORS mở (`origin: true`).
- **Production:** đặt `FRONTEND_URL=https://your-app.vercel.app` hoặc `ALLOWED_ORIGINS` (nhiều URL, phân tách bằng dấu phẩy). Nếu không đặt, trình duyệt gọi cross-origin sẽ bị từ chối.

## Bảo mật & KYC

- Mật khẩu chỉ lưu `passwordHash`; API không trả hash.
- **Có `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`:** ảnh CCCD upload lên bucket Storage (mặc định tên bucket `kyc`), DB lưu URL public. Trong Supabase: Storage → tạo bucket `kyc` → **Public bucket** (hoặc dùng signed URL sau này).
- **Không cấu hình Supabase Storage:** ảnh lưu file trong `uploads/kyc/`, DB lưu đường dẫn tương đối `/uploads/kyc/...` (phù hợp máy local; trên PaaS nên dùng Supabase Storage).

## Gói thuê & thanh toán

- Không tích hợp cổng thanh toán; `paymentStatus` có thể là `MOCK_PAID` khi tạo đơn.
- Đổi đồ (swap) yêu cầu user có `subscriptionPlanId`; số lần đổi còn lại trong tháng tính từ `swapLimit` của gói.

## License

Dự án demo / đồ án.
