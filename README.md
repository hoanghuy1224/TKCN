# TKCN — Hệ thống hỗ trợ Tìm kiếm Cứu nạn Hàng không

Hệ thống hỗ trợ chỉ huy điều hành tìm kiếm cứu nạn (TKCN) hàng không: quản lý sự cố
khẩn nguy, tính toán và trực quan hoá vùng tìm kiếm trên nền bản đồ GIS (sân bay,
đường bay, vùng thông báo bay/FIR, lãnh thổ, vùng biển), và xuất báo cáo phục vụ công
tác chỉ huy.

Kiến trúc gồm 2 phần tách biệt trong cùng repo:

- **`TKCN.Api`** — Backend ASP.NET Core 9 Web API, dữ liệu không gian trên PostGIS.
- **`TKCN.Web`** — Frontend React + TypeScript (Vite), bản đồ Leaflet.
- **`TKCN.Api.Tests`** — Unit test cho phần tính toán vùng tìm kiếm (xUnit).

## Tính năng chính

- **Quản lý sự cố khẩn nguy**: thêm/sửa/xoá/xem danh sách sự cố với đầy đủ thông tin
  nghiệp vụ (thông tin chuyến bay, toạ độ LKP, điều kiện khí tượng, nguồn tin báo...).
- **Chấm toạ độ LKP trực tiếp trên bản đồ** hoặc nhập tay, dùng chung cho cả form khai
  báo sự cố lẫn bước tính vùng tìm kiếm.
- **Tính vùng tìm kiếm theo phương pháp "hai điểm"**: nhập điểm LKP + điểm đến, hệ
  thống tự tính hình chữ nhật vùng tìm kiếm (buffer theo hải lý, mở rộng 10 hoặc 15 NM)
  và vẽ thẳng lên bản đồ dạng GeoJSON.
- **Bản đồ nền GIS nhiều lớp**: hệ thống sân bay, hệ thống đường bay, vùng thông báo
  bay (FIR), lãnh thổ Việt Nam, vùng biển — bật/tắt từng lớp, có chú giải.
- **Dashboard thống kê**: tổng số sự cố, số đã tính vùng tìm kiếm, số người bị ảnh
  hưởng, biểu đồ theo tháng và theo mức độ.
- **Xuất báo cáo PDF** cho từng sự cố kèm vùng tìm kiếm đã tính (hỗ trợ tiếng Việt).
- **Xác thực qua Keycloak** (OAuth2 password grant): backend đóng vai trò confidential
  client, client secret không lộ ra frontend.

> Hệ thống trước đây có kế hoạch hỗ trợ nhiều phương pháp tính vùng tìm kiếm (theo
> trạng thái máy bay, theo đường bay, theo điểm và hướng) nhưng hiện tại **chỉ triển
> khai phương pháp "theo hai điểm"** — các phương pháp còn lại chưa cài đặt.

## Công nghệ sử dụng

**Backend (`TKCN.Api`)**

- ASP.NET Core 9 Web API (C#)
- Entity Framework Core + Npgsql (Database First, không dùng migrations — scaffold từ
  CSDL PostGIS có sẵn)
- NetTopologySuite — xử lý hình học/toạ độ, buffer vùng tìm kiếm, serialize GeoJSON
- Xác thực JWT Bearer, Authority trỏ tới Keycloak (tự lấy JWKS qua OpenID metadata)
- xUnit cho unit test

**Frontend (`TKCN.Web`)**

- React 19 + TypeScript + Vite
- TanStack Router, TanStack Query, TanStack Table
- shadcn/ui (Radix UI) + Tailwind CSS v4
- React Hook Form + Zod
- Leaflet / react-leaflet — bản đồ và thao tác chấm điểm
- Recharts — biểu đồ dashboard
- jsPDF — xuất báo cáo PDF
- Zustand — quản lý state đăng nhập

**Hạ tầng**

- PostgreSQL + PostGIS — lưu dữ liệu không gian
- Keycloak — định danh & xác thực người dùng
- GeoServer, pgAdmin — công cụ hỗ trợ quản trị dữ liệu GIS (khai báo trong
  `docker-compose.yml`, không bắt buộc để chạy ứng dụng)

## Cấu trúc thư mục

```
TKCN/
├── TKCN.Api/              # Backend Web API
│   ├── Controllers/       # SuCoKhanNguyController, MapLayersController, AuthController
│   ├── Models/             # Entity EF Core (Database First)
│   ├── Services/           # TinhVungTimKiem — thuật toán tính vùng tìm kiếm
│   ├── Auth/                # Cấu hình Keycloak
│   └── Data/                 # AppDbContext
├── TKCN.Api.Tests/        # Unit test (xUnit) cho GeoCalculator
├── TKCN.Web/               # Frontend React (Vite)
│   └── src/
│       ├── features/       # Tính năng theo domain (su-co-khan-nguy, dashboard, ban-do, auth...)
│       ├── components/     # UI dùng chung (layout, shadcn/ui...)
│       └── routes/          # Định tuyến (TanStack Router, file-based)
├── docker-compose.yml      # PostGIS, pgAdmin, GeoServer, Keycloak
└── TKCN.sln
```

## Yêu cầu môi trường

- .NET SDK 9.0
- Node.js 20+ và npm (hoặc pnpm)
- Docker (để chạy PostGIS, Keycloak, ...) — hoặc tự cài đặt tương đương

## Cài đặt & chạy

### 1. Hạ tầng (PostGIS, Keycloak...)

```bash
docker compose up -d
```

Khởi tạo trong Keycloak (`http://localhost:8081`, đăng nhập `admin`/`admin`):

- Tạo realm `TKCN`.
- Tạo client `tkcn-web` (confidential, bật *Direct Access Grants* để dùng
  `grant_type=password`), lấy **Client secret** ở tab Credentials.
- Tạo user để đăng nhập thử.

### 2. Backend — `TKCN.Api`

Khai báo secret (không commit vào appsettings.json):

```bash
cd TKCN.Api
dotnet user-secrets set "ConnectionStrings:GisDb" "Host=localhost;Port=5432;Database=gisdb;Username=postgres;Password=123456"
dotnet user-secrets set "Keycloak:ClientSecret" "<client_secret_lay_tu_Keycloak>"
```

Chạy API (mặc định `http://localhost:5120`):

```bash
dotnet run
```

### 3. Frontend — `TKCN.Web`

```bash
cd TKCN.Web
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:5120
npm run dev -- --port 5174
```

> Lưu ý: chính sách CORS ở `Program.cs` hiện chỉ cho phép origin
> `http://localhost:5174` — nếu chạy frontend ở cổng khác (Vite mặc định `5173`),
> cần sửa lại `WithOrigins(...)` trong `TKCN.Api/Program.cs` hoặc chỉ định `--port 5174`
> như trên.

Mở `http://localhost:5174` và đăng nhập bằng tài khoản Keycloak đã tạo ở bước 1.

## Kiểm thử

```bash
# Backend
dotnet test

# Frontend
cd TKCN.Web
npm run test
```

## Ghi chú kỹ thuật đáng lưu ý

- Access token của Keycloak hiện không bật `ValidateAudience` (xem comment trong
  `Program.cs`) do realm demo chỉ có một client — hướng cải thiện khi triển khai thật
  là cấu hình audience mapper riêng cho client `TKCN` rồi bật lại kiểm tra này.
- Dữ liệu các lớp bản đồ nền (sân bay, đường bay, FIR, lãnh thổ, vùng biển) được
  scaffold Database First từ CSDL PostGIS có sẵn, không quản lý bằng EF Core Migrations.
