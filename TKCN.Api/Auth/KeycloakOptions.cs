namespace TKCN.Api.Auth;

// Cấu hình kết nối tới Keycloak, đọc từ appsettings.json (phần không nhạy cảm)
// + user-secrets (ClientSecret). Xem hướng dẫn set user-secrets trong README/chat.
public class KeycloakOptions
{
    public const string SectionName = "Keycloak";

    public string AuthServerUrl { get; set; } = string.Empty;
    public string Realm { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;

    // Issuer chuẩn OIDC của realm, dùng làm Authority cho JWT Bearer
    // và làm base URL để suy ra token endpoint.
    public string Issuer => $"{AuthServerUrl}/realms/{Realm}";

    public string TokenEndpoint => $"{Issuer}/protocol/openid-connect/token";
}
