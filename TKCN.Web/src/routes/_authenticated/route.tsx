import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores/auth-store'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  // Mọi route con của layout này (bao gồm /ban-do) đều yêu cầu đăng nhập.
  // Chưa có access token -> đá về /sign-in, kèm search "redirect" để sau khi
  // đăng nhập thành công UserAuthForm quay lại đúng trang vừa định vào.
  beforeLoad: ({ location }) => {
    const { accessToken } = useAuthStore.getState().auth
    if (!accessToken) {
      throw redirect({
        to: '/sign-in',
        search: { redirect: location.href },
      })
    }
  },
  component: AuthenticatedLayout,
})
