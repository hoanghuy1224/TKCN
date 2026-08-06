// Giải mã phần payload của JWT để đọc claim hiển thị lên UI (username, role, exp...).
// KHÔNG xác thực chữ ký ở đây - việc xác thực token là trách nhiệm của TKCN.Api
// (JWT Bearer + JWKS của Keycloak), phía frontend chỉ đọc thông tin để hiển thị.
export function decodeJwtPayload<T>(token: string): T {
  const payload = token.split('.')[1]
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  )
  return JSON.parse(json) as T
}
