import { useQuery } from '@tanstack/react-query'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { apiClient } from '@/lib/api-client'

type WeatherForecast = {
  date: string
  temperatureC: number
  temperatureF: number
  summary: string | null
}

async function fetchWeatherForecast() {
  const { data } = await apiClient.get<WeatherForecast[]>('/WeatherForecast')
  return data
}

export function ApiTest() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['weather-forecast'],
    queryFn: fetchWeatherForecast,
  })

  return (
    <>
      <Header>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main>
        <div className='mb-4'>
          <h1 className='text-2xl font-bold tracking-tight'>
            Kiểm tra kết nối API
          </h1>
          <p className='text-muted-foreground'>
            Trang này gọi thử endpoint <code>GET /WeatherForecast</code> của
            TKCN.Api để xác nhận frontend và backend đã nối thông với nhau.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Kết quả từ TKCN.Api</CardTitle>
            <CardDescription>
              Base URL: {import.meta.env.VITE_API_BASE_URL}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <p className='text-muted-foreground'>Đang gọi API...</p>
            )}

            {isError && (
              <p className='text-destructive'>
                Gọi API thất bại: {(error as Error).message}. Kiểm tra xem
                TKCN.Api đã chạy và CORS đã cho phép localhost:5173 chưa.
              </p>
            )}

            {data && (
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b text-left'>
                    <th className='py-2 pe-4'>Ngày</th>
                    <th className='py-2 pe-4'>Nhiệt độ (C)</th>
                    <th className='py-2 pe-4'>Nhiệt độ (F)</th>
                    <th className='py-2'>Mô tả</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((forecast) => (
                    <tr key={forecast.date} className='border-b'>
                      <td className='py-2 pe-4'>{forecast.date}</td>
                      <td className='py-2 pe-4'>{forecast.temperatureC}</td>
                      <td className='py-2 pe-4'>{forecast.temperatureF}</td>
                      <td className='py-2'>{forecast.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
