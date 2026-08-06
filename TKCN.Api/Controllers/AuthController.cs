using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using TKCN.Api.Auth;

namespace TKCN.Api.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public class AuthController(
    IHttpClientFactory httpClientFactory,
    IOptions<KeycloakOptions> keycloakOptions,
    ILogger<AuthController> logger)
    : ControllerBase
{
    private readonly KeycloakOptions _keycloak = keycloakOptions.Value;

    public record LoginRequest(string Username, string Password);

    public record LoginResponse(string AccessToken, string RefreshToken, int ExpiresIn, string TokenType);

    // Token response thô từ Keycloak (snake_case theo chuẩn OAuth2/OIDC).
    private record KeycloakTokenResponse(
        [property: JsonPropertyName("access_token")] string AccessToken,
        [property: JsonPropertyName("refresh_token")] string RefreshToken,
        [property: JsonPropertyName("expires_in")] int ExpiresIn,
        [property: JsonPropertyName("token_type")] string TokenType);

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        var httpClient = httpClientFactory.CreateClient();

        // Backend đóng vai trò "confidential client": tự thêm client_secret vào
        // request tới Keycloak. Trình duyệt/SPA không bao giờ thấy client_secret.
        var form = new Dictionary<string, string>
        {
            ["grant_type"] = "password",
            ["client_id"] = _keycloak.ClientId,
            ["client_secret"] = _keycloak.ClientSecret,
            ["username"] = request.Username,
            ["password"] = request.Password,
            ["scope"] = "openid",
        };

        using var keycloakResponse = await httpClient.PostAsync(
            _keycloak.TokenEndpoint,
            new FormUrlEncodedContent(form));

        if (!keycloakResponse.IsSuccessStatusCode)
        {
            // Log chi tiết lỗi thật từ Keycloak ra console server (vd: "invalid_client"
            // khi thiếu/sai client_secret, "invalid_grant" khi sai username/password)
            // để dev tự chẩn đoán, KHÔNG trả các chi tiết này ra ngoài cho client.
            var keycloakError = await keycloakResponse.Content.ReadAsStringAsync();
            logger.LogWarning(
                "Keycloak từ chối login (HTTP {StatusCode}) cho username '{Username}': {Error}",
                (int)keycloakResponse.StatusCode, request.Username, keycloakError);

            return Unauthorized(new { message = "Sai tên đăng nhập hoặc mật khẩu." });
        }

        var tokenResult = await keycloakResponse.Content.ReadFromJsonAsync<KeycloakTokenResponse>();
        if (tokenResult is null)
        {
            return StatusCode(StatusCodes.Status502BadGateway,
                new { message = "Keycloak trả về dữ liệu không hợp lệ." });
        }

        return Ok(new LoginResponse(
            tokenResult.AccessToken,
            tokenResult.RefreshToken,
            tokenResult.ExpiresIn,
            tokenResult.TokenType)
        );
    }
}
