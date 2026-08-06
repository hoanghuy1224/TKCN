using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using NetTopologySuite.IO.Converters;
using TKCN.Api.Auth;
using TKCN.Api.Data;
using TKCN.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ==============================
// Services
// ==============================

const string WebClientCorsPolicy = "WebClientCorsPolicy";

// Connection string PostGIS:
// Development  -> User Secrets
// Production   -> Environment Variables
var gisConnectionString = builder.Configuration.GetConnectionString("GisDb")
    ?? throw new InvalidOperationException(
        "Thiếu connection string 'ConnectionStrings:GisDb'. " +
        "Thiết lập bằng: dotnet user-secrets set " +
        "\"ConnectionStrings:GisDb\" " +
        "\"Host=...;Database=...;Username=...;Password=...\"");

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        gisConnectionString,
        npgsqlOptions => npgsqlOptions.UseNetTopologySuite()));

// GeoCalculator: tính vùng tìm kiếm (theo đường bay / theo hai điểm) cho sự cố khẩn nguy.
builder.Services.AddScoped<IGeoCalculator, TinhVungTimKiem>();

// Controllers + GeoJSON
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(
            new GeoJsonConverterFactory());
    });

// OpenAPI
builder.Services.AddOpenApi();

// CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy(WebClientCorsPolicy, policy =>
    {
        policy
            .WithOrigins("http://localhost:5174")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Keycloak:
// - AuthServerUrl/Realm/ClientId đọc từ appsettings.json (không nhạy cảm).
// - ClientSecret PHẢI đọc từ user-secrets (dev) / biến môi trường (production):
//   dotnet user-secrets set "Keycloak:ClientSecret" "<client_secret_lay_tu_Keycloak>"
builder.Services.Configure<KeycloakOptions>(builder.Configuration.GetSection(KeycloakOptions.SectionName));
var keycloakOptions = builder.Configuration.GetSection(KeycloakOptions.SectionName).Get<KeycloakOptions>()
    ?? throw new InvalidOperationException(
        $"Thiếu cấu hình '{KeycloakOptions.SectionName}' trong appsettings.json.");

// HttpClient dùng để AuthController gọi tới token endpoint của Keycloak.
builder.Services.AddHttpClient();

// JWT Bearer: xác thực access token do Keycloak cấp cho MỌI request có
// header "Authorization: Bearer <token>".
// Authority = Issuer -> ASP.NET Core tự GET "{Authority}/.well-known/openid-configuration"
// để lấy jwks_uri, rồi tự tải public key và cache lại (tự refresh khi Keycloak xoay key).
// Không cần tự cấu hình JWKS URI thủ công.
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = keycloakOptions.Issuer;

        // Keycloak trong môi trường dev chạy http (không có TLS) -> phải tắt yêu cầu
        // HTTPS khi lấy metadata/JWKS. TUYỆT ĐỐI bật lại (true, mặc định) ở production
        // khi Keycloak đã có HTTPS, nếu không sẽ dễ bị tấn công man-in-the-middle
        // khi server tải khóa xác minh chữ ký.
        options.RequireHttpsMetadata = false;

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = keycloakOptions.Issuer,

            // Đánh đổi bảo mật: Keycloak mặc định KHÔNG thêm "aud" khớp với từng
            // client (access token mặc định có aud = "account"), nên validate
            // audience theo ClientId sẽ luôn fail nếu không cấu hình thêm.
            // -> Tạm tắt ValidateAudience để chạy được ngay trong đồ án (chấp nhận
            //    được vì hiện chỉ có 1 client "TKCN" trong realm "TKCN").
            // Cách làm CHẶT hơn (nên ghi vào báo cáo là hướng cải thiện):
            //   Keycloak Admin Console -> Clients -> TKCN -> Client scopes ->
            //   "TKCN-dedicated" -> Add mapper -> By configuration -> Audience ->
            //   Included Client Audience = TKCN. Sau đó bật lại:
            //   ValidateAudience = true, ValidAudience = keycloakOptions.ClientId.
            ValidateAudience = false,

            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
        };

    });

builder.Services.AddAuthorization();


// ==============================
// Build Application
// ==============================

var app = builder.Build();

// Warm up cấu hình OIDC (jwks_uri, public key ký JWT...) của Keycloak NGAY khi API khởi
// động, thay vì để JwtBearerHandler tự lấy (lazy) vào lúc request ĐẦU TIÊN cần xác thực.
//
// Không warm up thì request xác thực đầu tiên - thường là cả LOẠT request chạy song song
// ngay sau khi FE vừa đăng nhập xong (GET /api/su-co + 5 lớp /api/map-layers) - có thể trả
// về 401 vì đang chờ fetch xong config đó, dù access token hoàn toàn hợp lệ. FE lại coi MỌI
// 401 là "phiên hết hạn" (xem QueryCache.onError trong main.tsx): tự xoá token vừa đăng nhập
// và đá về lại trang đăng nhập -> người dùng thấy như đăng nhập bị "thất bại", phải bấm lại
// nhiều lần mới "trúng" lúc config đã cache xong. Chỉ log cảnh báo nếu Keycloak chưa sẵn sàng
// lúc khởi động (request thật sự đầu tiên vẫn tự fetch lại bình thường), KHÔNG chặn app
// khởi động vì lỗi này.
using (var warmUpScope = app.Services.CreateScope())
{
    try
    {
        var jwtBearerOptions = warmUpScope.ServiceProvider
            .GetRequiredService<IOptionsMonitor<JwtBearerOptions>>()
            .Get(JwtBearerDefaults.AuthenticationScheme);

        if (jwtBearerOptions.ConfigurationManager is not null)
        {
            await jwtBearerOptions.ConfigurationManager.GetConfigurationAsync(CancellationToken.None);
        }
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex,
            "Không lấy được cấu hình OIDC của Keycloak lúc khởi động API " +
            "(request đầu tiên cần xác thực sẽ tự thử lấy lại).");
    }
}


// ==============================
// HTTP Request Pipeline
// ==============================

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// CORS
app.UseCors(WebClientCorsPolicy);

// HTTPS
//app.UseHttpsRedirection();

// Authentication PHẢI đứng trước Authorization: middleware này đọc header
// Authorization, xác thực chữ ký/issuer/hạn token rồi build ra User (ClaimsPrincipal)
// cho request. Authorization phía sau chỉ đọc lại User đó để quyết định cho qua hay chặn.
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();