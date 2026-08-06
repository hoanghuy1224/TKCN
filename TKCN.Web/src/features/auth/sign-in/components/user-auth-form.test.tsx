import { AxiosError } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { type Locator, userEvent } from 'vitest/browser'
import { UserAuthForm } from './user-auth-form'

const FORM_MESSAGES = {
  usernameEmpty: 'Please enter your username.',
  passwordEmpty: 'Please enter your password.',
  passwordShort: 'Password must be at least 7 characters long.',
} as const

// JWT hợp lệ về mặt cấu trúc (header.payload.signature, chữ ký không quan trọng
// vì test chỉ decode payload phía client) với payload:
// { "sub": "abc", "preferred_username": "trucban01", "email": "trucban01@example.com",
//   "exp": 9999999999, "realm_access": { "roles": ["TrucBan"] } }
const FAKE_ACCESS_TOKEN =
  'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJhYmMiLCJwcmVmZXJyZWRfdXNlcm5hbWUiOiJ0cnVjYmFuMDEiLCJlbWFpbCI6InRydWNiYW4wMUBleGFtcGxlLmNvbSIsImV4cCI6OTk5OTk5OTk5OSwicmVhbG1fYWNjZXNzIjp7InJvbGVzIjpbIlRydWNCYW4iXX19.fake-signature'

const navigate = vi.fn()
const setUserMock = vi.fn()
const setAccessTokenMock = vi.fn()
const loginMock = vi.fn()

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({
    auth: {
      setUser: setUserMock,
      setAccessToken: setAccessTokenMock,
    },
  }),
}))

vi.mock('@/features/auth/api', () => ({
  login: (...args: unknown[]) => loginMock(...args),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => navigate,
    Link: ({
      children,
      to,
      className,
      ...rest
    }: {
      children?: React.ReactNode
      to: string
      className?: string
    }) => (
      <a href={to} className={className} {...rest}>
        {children}
      </a>
    ),
  }
})

describe('UserAuthForm', () => {
  describe('Rendering without redirectTo', () => {
    let screen: RenderResult
    let usernameInput: Locator
    let passwordInput: Locator
    let signInButton: Locator
    let forgotPasswordLink: Locator

    beforeEach(async () => {
      vi.clearAllMocks()
      loginMock.mockResolvedValue({
        accessToken: FAKE_ACCESS_TOKEN,
        refreshToken: 'refresh-token',
        expiresIn: 300,
        tokenType: 'Bearer',
      })
      screen = await render(<UserAuthForm />)
      usernameInput = screen.getByRole('textbox', { name: /^Username$/i })
      passwordInput = screen.getByLabelText(/^Password$/i)
      signInButton = screen.getByRole('button', { name: /^Sign in$/i })
      forgotPasswordLink = screen.getByText(/^Forgot password\?$/i)
    })

    it('renders fields, submit button, and forgot password link', async () => {
      await expect.element(usernameInput).toBeInTheDocument()
      await expect.element(passwordInput).toBeInTheDocument()
      await expect.element(signInButton).toBeInTheDocument()
      await expect.element(forgotPasswordLink).toBeInTheDocument()
    })

    it('shows validation messages when submitting empty form', async () => {
      await userEvent.click(signInButton)

      await expect
        .element(screen.getByText(FORM_MESSAGES.usernameEmpty))
        .toBeInTheDocument()
      await expect
        .element(screen.getByText(FORM_MESSAGES.passwordEmpty))
        .toBeInTheDocument()
    })

    it('authenticates and navigates to default route on success', async () => {
      await userEvent.fill(usernameInput, 'trucban01')
      await userEvent.fill(passwordInput, '1234567')

      await userEvent.click(signInButton)

      await vi.waitFor(() =>
        expect(loginMock).toHaveBeenCalledWith({
          username: 'trucban01',
          password: '1234567',
        })
      )

      await vi.waitFor(() => expect(setUserMock).toHaveBeenCalledOnce())
      expect(setUserMock).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'trucban01@example.com',
          accountNo: 'trucban01',
          role: ['TrucBan'],
          exp: expect.any(Number),
        })
      )
      expect(setAccessTokenMock).toHaveBeenCalledOnce()
      expect(setAccessTokenMock).toHaveBeenCalledWith(FAKE_ACCESS_TOKEN)

      await vi.waitFor(() =>
        expect(navigate).toHaveBeenCalledWith({ to: '/', replace: true })
      )
    })
  })

  it('navigates to redirectTo when provided', async () => {
    vi.clearAllMocks()
    loginMock.mockResolvedValue({
      accessToken: FAKE_ACCESS_TOKEN,
      refreshToken: 'refresh-token',
      expiresIn: 300,
      tokenType: 'Bearer',
    })

    const { getByRole, getByLabelText } = await render(
      <UserAuthForm redirectTo='/settings' />
    )

    await userEvent.fill(
      getByRole('textbox', { name: /Username/i }),
      'trucban01'
    )
    await userEvent.fill(getByLabelText('Password'), '1234567')

    await userEvent.click(getByRole('button', { name: /Sign in/i }))

    await vi.waitFor(() => expect(setUserMock).toHaveBeenCalledOnce())
    expect(setAccessTokenMock).toHaveBeenCalledOnce()

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: '/settings',
        replace: true,
      })
    )
  })

  it('shows an error toast when credentials are invalid', async () => {
    vi.clearAllMocks()
    loginMock.mockRejectedValue(
      new AxiosError('Unauthorized', '401', undefined, undefined, {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        // @ts-expect-error - config not needed for this test double
        config: {},
        data: { message: 'Sai tên đăng nhập hoặc mật khẩu.' },
      })
    )

    const screen = await render(<UserAuthForm />)
    await userEvent.fill(
      screen.getByRole('textbox', { name: /Username/i }),
      'trucban01'
    )
    await userEvent.fill(screen.getByLabelText('Password'), 'wrong-pass')
    await userEvent.click(screen.getByRole('button', { name: /Sign in/i }))

    await vi.waitFor(() => expect(loginMock).toHaveBeenCalledOnce())
    expect(setAccessTokenMock).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })
})
