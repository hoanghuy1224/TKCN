import { type SVGProps } from 'react'
import { cn } from '@/lib/utils'

// Biểu tượng la bàn/phao cứu sinh — gợi hình định vị + cứu nạn, dùng thống nhất cho
// logo trong app (sidebar, trang đăng nhập) và favicon (xem public/images/favicon*.svg).
export function Logo({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox='0 0 24 24'
      xmlns='http://www.w3.org/2000/svg'
      height='24'
      width='24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={cn('size-6', className)}
      {...props}
    >
      <title>Tìm kiếm Cứu nạn Hàng không</title>
      <circle cx='12' cy='12' r='9' />
      <circle cx='12' cy='12' r='3.25' />
      <path d='M12 3v5.2M12 15.8V21M3 12h5.2M15.8 12H21' />
    </svg>
  )
}
