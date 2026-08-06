import { apiClient } from '@/lib/api-client'

export interface LoginRequest {
  username: string
  password: string
}

// Khớp với AuthController.LoginResponse phía TKCN.Api (camelCase do
// ASP.NET Core mặc định serialize JSON theo camelCase).
export interface LoginResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
  tokenType: string
}

// Claim chính lấy từ access token do Keycloak cấp, dùng để hiển thị thông tin
// người dùng trên UI (không dùng để tự xác thực - việc đó backend đã làm).
export interface KeycloakAccessTokenClaims {
  sub: string
  preferred_username: string
  email?: string
  exp: number
  realm_access?: {
    roles: string[]
  }
}

export async function login(request: LoginRequest) {
  const { data } = await apiClient.post<LoginResponse>('/api/auth/login', request)
  return data
}
