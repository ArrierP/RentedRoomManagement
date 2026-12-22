# Hệ Thống Quản Lý Phòng Trọ (Rented Room Management)

Đồ án học phần **Phân tích Thiết kế Hướng đối tượng** — Nhóm **2 mình 1 mã** (Khoa CNTT, Trường Đại học Sư phạm TP.HCM).

Hệ thống hỗ trợ **Chủ trọ** quản lý toàn diện khu trọ (phòng, khách thuê, người ở ghép, hợp đồng, ghi chỉ số điện nước, lập hóa đơn tự động, xác nhận thanh toán, xuất phiếu PDF, thống kê doanh thu) và cung cấp **Cổng thông tin riêng cho Người thuê** để tra cứu hợp đồng, chỉ số tiêu thụ và tải hóa đơn PDF.

---

## Công nghệ sử dụng

- **Frontend (`client/`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4.
- **Backend (`server/`)**: Node.js, Express, TypeScript, PostgreSQL (`pg` raw SQL), Zod, Pino, Morgan, PDFKit, JSON Web Token (`jsonwebtoken`), `bcryptjs`.
- **Cơ sở dữ liệu & Hạ tầng**: PostgreSQL 16 (Docker Compose).

---

## Cấu trúc thư mục

```text
RentedRoomManagement/
├── docker-compose.yml              # Khởi chạy PostgreSQL 16 + auto-init schema
├── README.md
├── client/                         # React + Vite frontend
│   ├── vite.config.ts              # Proxy /api -> http://localhost:4000
│   └── src/
│       ├── components/             # UI components dùng chung (DataTable, ModalShell, Stat...)
│       ├── lib/                    # apiFetch wrapper, formatters, download PDF
│       ├── pages/
│       │   ├── LoginPage.tsx       # Đăng nhập / Đăng ký (Chủ trọ & Người thuê)
│       │   ├── LandlordDashboard.tsx & LandlordModals.tsx
│       │   └── TenantPortal.tsx    # Giao diện tra cứu riêng cho Người thuê
│       └── types/                  # TypeScript interfaces
└── server/                         # Express + TypeScript backend (kiến trúc 3 lớp)
    ├── .env.example
    └── src/
        ├── config/                 # env.ts (Zod), logger.ts (Pino + Morgan)
        ├── database/               # pool.ts, migrate.ts, seed.ts, migrations/001_init.sql
        ├── middlewares/            # auth, validate (Zod), error handler
        ├── models/                 # Raw SQL queries (pg)
        ├── services/               # Business logic, transactions, pdf.service.ts
        ├── controllers/            # HTTP handlers
        ├── routers/                # Express routes (/api/v1/*)
        └── validators/             # Zod schemas
```

---

## Tính năng & Ràng buộc nghiệp vụ

### Chức năng chính (UC01 – UC10)
- **UC01 — Quản lý phòng trọ**: Thêm/sửa/xem chi tiết phòng, lọc theo trạng thái (`Trống`, `Đang thuê`, `Sắp trả`, `Bảo trì`).
- **UC02 — Quản lý khách thuê & người ở ghép**: Quản lý hồ sơ khách thuê chính, khai báo người ở ghép, tùy chọn tạo tài khoản đăng nhập cho khách.
- **UC03 & UC10 — Hợp đồng & Thanh lý**: Lập hợp đồng thuê, gia hạn hợp đồng, thanh lý hợp đồng (khấu trừ chi phí phát sinh và tính tiền hoàn cọc).
- **UC04 — Ghi chỉ số điện nước**: Tự động gợi ý chỉ số cũ từ kỳ trước, tính lượng tiêu thụ và thành tiền theo bảng đơn giá.
- **UC05, UC06, UC07, UC08 — Hóa đơn, Thanh toán & Xuất PDF**: Tự động tổng hợp tiền phòng + điện nước + dịch vụ cố định, xác nhận thu tiền (Tiền mặt / Chuyển khoản), và **server generate file PDF** phiếu thu (`pdfkit`).
- **UC09 — Báo cáo & Thống kê**: Tổng hợp tỷ lệ lấp đầy, doanh thu theo tháng, công nợ tồn đọng và hợp đồng sắp hết hạn.
- **Cổng Người thuê (Tenant Portal)**: Người thuê đăng nhập để xem hợp đồng đang hiệu lực, danh sách người ở ghép, lịch sử chỉ số điện nước và tải hóa đơn PDF.

### Ràng buộc toàn vẹn & Quy tắc nghiệp vụ
- **R1**: Mỗi phòng chỉ có tối đa 1 hợp đồng đang hiệu lực tại cùng một thời điểm (partial unique index `uq_active_contract_per_room`).
- **R2**: Tổng số người cư trú (`1` khách chính + số người ở ghép) không vượt quá `max_occupants` của phòng.
- **R3**: Mỗi hợp đồng chỉ được lập tối đa 1 hóa đơn cho cùng một kỳ `(billing_month, billing_year)`.
- **R4**: Mỗi người dùng (`users`) liên kết tối đa 1 tài khoản (`accounts`).
- **BR01 / BR02 / BR06**: Chỉ lập hợp đồng cho phòng `TRONG`; lập xong phòng chuyển `DANG_THUE`; thanh lý xong phòng chuyển về `TRONG`.
- **BR03**: Chỉ số điện/nước mới phải lớn hơn hoặc bằng chỉ số cũ.
- **BR07**: Chỉ xác nhận `DA_THANH_TOAN` khi thu đủ tổng số tiền hóa đơn.
- **BR08**: Ngày kết thúc hợp đồng phải lớn hơn ngày bắt đầu.

---

## Hướng dẫn cài đặt & chạy dự án

### 1. Yêu cầu môi trường
- **Node.js** >= 20
- **Docker Desktop** (đang chạy để khởi tạo PostgreSQL)

### 2. Khởi chạy PostgreSQL
Tại thư mục gốc `RentedRoomManagement/`:

```bash
docker compose up -d postgres
```

### 3. Cấu hình & chạy Backend (`server/`)
```bash
cd server
cp .env.example .env    # (hoặc dùng file .env có sẵn cho môi trường local)
npm install
npm run db:migrate      # Chạy migration (an toàn khi chạy lại nhiều lần)
npm run db:seed         # Tạo dữ liệu mẫu (Chủ trọ, Khách thuê, Phòng, HĐ, Hóa đơn)
npm run dev             # Chạy server ở http://localhost:4000
```

> **Lưu ý trên Windows PowerShell**: Nếu gặp lỗi chặn chạy script (`npm.ps1 cannot be loaded`), hãy dùng `npm.cmd` thay cho `npm` (ví dụ: `npm.cmd run dev`).

### 4. Chạy Frontend (`client/`)
Mở terminal mới tại thư mục `client/`:

```bash
cd client
npm install
npm run dev             # Chạy Vite dev server ở http://localhost:5173
```

Truy cập `http://localhost:5173` trên trình duyệt.

---

## Tài khoản thử nghiệm (Seed Data)

| Vai trò | Tên đăng nhập / SĐT | Mật khẩu |
| :--- | :--- | :--- |
| **Chủ nhà trọ** (`LANDLORD`) | `chutro@nhatro.vn` | `123456` |
| **Người thuê** (`TENANT` - P.101) | `0905128831` | `123456` |
| **Người thuê** (`TENANT` - P.102) | `0938160942` | `123456` |
| **Người thuê** (`TENANT` - P.201) | `0982264410` | `123456` |

---

## Danh sách API chính (`/api/v1`)

- `GET /health` — Kiểm tra trạng thái server
- `POST /auth/login`, `POST /auth/register`, `GET /auth/me` — Xác thực & thông tin tài khoản
- `GET|POST /rooms`, `GET|PATCH|DELETE /rooms/:id` — Quản lý phòng trọ
- `GET|POST /tenants`, `GET /tenants/primary`, `PATCH /tenants/:id`, `POST /tenants/roommates`, `DELETE /tenants/roommates/:id` — Quản lý khách thuê & người ở ghép
- `GET|POST /contracts`, `GET /contracts/:id`, `PATCH /contracts/:id/renew`, `POST /contracts/:id/liquidate` — Hợp đồng & thanh lý
- `GET|POST /meters`, `GET /meters/services`, `PATCH /meters/services/:id` — Chỉ số điện nước & đơn giá dịch vụ
- `GET /invoices`, `GET /invoices/:id`, `GET /invoices/:id/pdf`, `POST /invoices/generate`, `POST /invoices/:id/pay` — Hóa đơn, thanh toán & xuất PDF
- `GET /reports/overview`, `GET /reports/revenue` — Báo cáo tổng quan & doanh thu
- `GET /portal/dashboard` — Dữ liệu cổng thông tin dành riêng cho Người thuê
