import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { AxiosError } from 'axios'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { decodeJwtPayload } from '@/lib/jwt'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'
import { login, type KeycloakAccessTokenClaims } from '@/features/auth/api'

const formSchema = z.object({
  username: z.string().min(1, 'Vui lòng nhập tên đăng nhập.'),
  password: z
    .string()
    .min(1, 'Vui lòng nhập mật khẩu.')
    .min(7, 'Mật khẩu phải có ít nhất 7 ký tự.'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    try {
      // Gọi thật tới POST /api/auth/login của TKCN.Api. Backend sẽ dùng
      // grant_type=password để đổi username/password lấy token từ Keycloak
      // (client_secret chỉ nằm ở backend, không lộ ra ngoài response này).
      const tokenResponse = await login({
        username: data.username,
        password: data.password,
      })

      auth.setAccessToken(tokenResponse.accessToken)

      // Access token của Keycloak là JWT -> giải mã payload để lấy thông tin
      // hiển thị (username, role, hạn dùng), không cần gọi thêm API nào khác.
      const claims = decodeJwtPayload<KeycloakAccessTokenClaims>(
        tokenResponse.accessToken
      )
      auth.setUser({
        accountNo: claims.preferred_username,
        email: claims.email ?? claims.preferred_username,
        role: claims.realm_access?.roles ?? [],
        exp: claims.exp * 1000, // JWT "exp" tính bằng giây -> đổi sang mili-giây
      })

      toast.success(`Chào mừng trở lại, ${claims.preferred_username}!`)

      // Redirect to the stored location or default to dashboard
      const targetPath = redirectTo || '/'
      navigate({ to: targetPath, replace: true })
    } catch (error) {
      const message =
        error instanceof AxiosError && error.response?.status === 401
          ? 'Sai tên đăng nhập hoặc mật khẩu.'
          : 'Đăng nhập thất bại. Vui lòng thử lại.'
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='username'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tên đăng nhập</FormLabel>
              <FormControl>
                <Input placeholder='ten.dang.nhap' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Mật khẩu</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='absolute inset-e-0 -top-0.5 text-sm font-medium text-muted-foreground hover:opacity-75'
              >
                Quên mật khẩu?
              </Link>
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Đăng nhập
        </Button>
      </form>
    </Form>
  )
}
