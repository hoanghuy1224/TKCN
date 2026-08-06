import type { KeycloakAccessTokenClaims } from '@/features/auth/api'
import { decodeJwtPayload } from '@/lib/jwt'
import { useAuthStore } from '@/stores/auth-store'

export type CurrentUser = {
  name: string
  email: string
  roles: string[]
}

// auth.user chỉ được set lúc đăng nhập (xem user-auth-form.tsx) và KHÔNG được lưu lại
// qua reload trang (chỉ accessToken được lưu cookie, xem auth-store.ts) — nếu chỉ đọc
// auth.user thì F5 trang xong sẽ mất tên người dùng dù vẫn còn đăng nhập. Fallback tự
// giải mã lại claim từ accessToken trong trường hợp đó thay vì hiện trống/sai lệch.
export function useCurrentUser(): CurrentUser | null {
  const { auth } = useAuthStore()

  if (auth.user) {
    return {
      name: auth.user.accountNo,
      email: auth.user.email,
      roles: auth.user.role,
    }
  }

  if (!auth.accessToken) return null

  try {
    const claims = decodeJwtPayload<KeycloakAccessTokenClaims>(
      auth.accessToken
    )
    return {
      name: claims.preferred_username,
      email: claims.email ?? claims.preferred_username,
      roles: claims.realm_access?.roles ?? [],
    }
  } catch {
    return null
  }
}
