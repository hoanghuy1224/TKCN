import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import type { SuCoKhanNguy } from '@/features/su-co-khan-nguy/api'

// Danh sách rút gọn, bấm vào chuyển sang trang quản lý sự cố (bản đồ chính của app) —
// dashboard chỉ tổng hợp nhanh, mọi thao tác chi tiết (xem/sửa/tính vùng tìm kiếm) đều
// làm ở đó, không lặp lại UI ở đây.
export function SuCoGanDay({ danhSach }: { danhSach: SuCoKhanNguy[] }) {
  if (danhSach.length === 0) {
    return (
      <p className='py-8 text-center text-sm text-muted-foreground'>
        Chưa có sự cố nào được ghi nhận.
      </p>
    )
  }

  return (
    <div className='flex flex-col divide-y'>
      {danhSach.map((suCo) => (
        <Link
          key={suCo.id}
          to='/su-co-khan-nguy'
          className='-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 first:pt-0 hover:bg-accent/50 last:pb-0'
        >
          <div className='min-w-0'>
            <p className='truncate text-sm font-medium'>{suCo.tenSuCo}</p>
            <p className='truncate text-xs text-muted-foreground'>
              {formatThoiGian(suCo)} · {suCo.mucDoSuCo ?? 'Chưa xác định mức độ'}
            </p>
          </div>
          <Badge
            variant={suCo.coVungTimKiem ? 'secondary' : 'outline'}
            className='shrink-0'
          >
            {suCo.coVungTimKiem ? 'Đã có vùng TK' : 'Chưa tính vùng TK'}
          </Badge>
        </Link>
      ))}
    </div>
  )
}

function formatThoiGian(suCo: SuCoKhanNguy) {
  const raw = suCo.thoiGianXayRa ?? suCo.createdAt
  if (!raw) return 'Chưa rõ thời gian'
  return new Date(raw).toLocaleString('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
}
