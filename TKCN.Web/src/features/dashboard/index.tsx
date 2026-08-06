import { AlertTriangle, ListChecks, MapPinned, Users } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MucDoChart } from './components/muc-do-chart'
import { StatCard } from './components/stat-card'
import { SuCoGanDay } from './components/su-co-gan-day'
import { SuCoTheoThangChart } from './components/su-co-theo-thang-chart'
import { useDashboardData } from './hooks/use-dashboard-data'

// Dashboard tổng quan tình hình sự cố khẩn nguy — thay cho khung "Chỉ số A/B/C/D, chưa có
// dữ liệu" trước đây. Toàn bộ số liệu tự tính từ GET /api/su-co (xem use-dashboard-data.ts),
// không có API riêng cho trang này.
export function Dashboard() {
  const { data, isLoading } = useDashboardData()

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
          <h1 className='text-2xl font-bold tracking-tight'>Tổng quan</h1>
          <p className='text-sm text-muted-foreground'>
            Thống kê nhanh tình hình sự cố khẩn nguy hàng không.
          </p>
        </div>

        {isLoading || !data ? (
          <DashboardSkeleton />
        ) : (
          <div className='space-y-4'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <StatCard
                label='Tổng số sự cố'
                value={data.tongSoSuCo.toLocaleString('vi-VN')}
                description='Từ trước tới nay'
                icon={AlertTriangle}
              />
              <StatCard
                label='Đã tính vùng tìm kiếm'
                value={`${data.soDaTinhVungTimKiem}/${data.tongSoSuCo}`}
                description={
                  data.soChuaTinhVungTimKiem > 0
                    ? `Còn ${data.soChuaTinhVungTimKiem} sự cố chưa tính`
                    : 'Đã tính đủ cho mọi sự cố'
                }
                icon={MapPinned}
              />
              <StatCard
                label='Người bị ảnh hưởng'
                value={data.tongNguoiBiAnhHuong.toLocaleString('vi-VN')}
                description='Tổng hành khách + phi hành đoàn'
                icon={Users}
              />
              <StatCard
                label='Sự cố 30 ngày qua'
                value={data.soSuCo30NgayQua.toLocaleString('vi-VN')}
                description='Tính theo thời gian xảy ra'
                icon={ListChecks}
              />
            </div>

            <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
              <Card className='col-span-1 lg:col-span-4'>
                <CardHeader>
                  <CardTitle>Sự cố theo tháng</CardTitle>
                  <CardDescription>6 tháng gần nhất</CardDescription>
                </CardHeader>
                <CardContent className='ps-2'>
                  <SuCoTheoThangChart data={data.theoThang} />
                </CardContent>
              </Card>

              <Card className='col-span-1 lg:col-span-3'>
                <CardHeader>
                  <CardTitle>Sự cố gần đây</CardTitle>
                  <CardDescription>
                    {data.ganDay.length} sự cố mới nhất
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SuCoGanDay danhSach={data.ganDay} />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Số sự cố theo mức độ</CardTitle>
                <CardDescription>
                  Phân loại theo mức độ sự cố đã ghi nhận
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.theoMucDo.length === 0 ? (
                  <p className='py-8 text-center text-sm text-muted-foreground'>
                    Chưa có dữ liệu.
                  </p>
                ) : (
                  <MucDoChart data={data.theoMucDo} />
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </Main>
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className='h-28' />
        ))}
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
        <Skeleton className='col-span-1 h-80 lg:col-span-4' />
        <Skeleton className='col-span-1 h-80 lg:col-span-3' />
      </div>
      <Skeleton className='h-64' />
    </div>
  )
}
