import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { SuCoKhanNguy } from '../api'
import { mauMucDo } from '../lib/muc-do-mau'

type SuCoInfoCardProps = {
  suCo: SuCoKhanNguy
}

// Hiển thị thông tin sự cố đọc từ SuCoKhanNguy — chỉ đọc, bỏ qua field rỗng/null
// để không hiện hàng loạt dòng "Chưa có dữ liệu" trống rỗng.
export function SuCoInfoCard({ suCo }: SuCoInfoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{suCo.tenSuCo}</CardTitle>
        <Badge className={mauMucDo(suCo.mucDoSuCo).badge}>
          {suCo.mucDoSuCo ?? 'Chưa xác định mức độ'}
        </Badge>
      </CardHeader>
      <CardContent className='space-y-1 text-sm'>
        <InfoRow label='Chuyến bay' value={suCo.tenChuyenBay} />
        <InfoRow label='Loại tàu bay' value={suCo.loaiTauBay} />
        <InfoRow label='Đăng bạ' value={suCo.dangBa} />
        <InfoRow label='Màu sắc tàu bay' value={suCo.mauSacTauBay} />
        <InfoRow label='Hãng hàng không' value={suCo.hangHangKhong} />
        <InfoRow label='Điểm khởi hành' value={suCo.diemKhoiHanh} />
        <InfoRow label='Điểm đến' value={suCo.diemDen} />
        <InfoRow label='Đường bay' value={suCo.duongBay} />
        <InfoRow
          label='Độ cao'
          value={suCo.doCao != null ? `${suCo.doCao} m` : null}
        />
        <InfoRow
          label='Vận tốc'
          value={suCo.vanToc != null ? `${suCo.vanToc} km/h` : null}
        />
        <InfoRow
          label='Hướng bay'
          value={suCo.huongBay != null ? `${suCo.huongBay}°` : null}
        />
        <InfoRow
          label='Toạ độ LKP'
          value={
            suCo.lkpLat != null && suCo.lkpLon != null
              ? `${suCo.lkpLat.toFixed(4)}, ${suCo.lkpLon.toFixed(4)}`
              : null
          }
        />
        <InfoRow label='Địa điểm sự cố' value={suCo.diaDiemSuCo} />
        <InfoRow label='Địa hình' value={suCo.diaHinh} />
        <InfoRow label='Điều kiện khí tượng' value={suCo.dieuKienKhiTuong} />
        <InfoRow label='Số hành khách' value={suCo.soHanhKhach} />
        <InfoRow label='Số phi hành đoàn' value={suCo.soPhiHanhDoan} />
        <InfoRow label='Sân bay dự bị' value={suCo.sanBayDuBi} />
        <InfoRow label='Nguồn tin báo' value={suCo.nguonTinBao} />
        <InfoRow label='Ý định tổ lái' value={suCo.yDinhToLai} />
        <InfoRow label='Chi tiết sự cố' value={suCo.chiTietSuCo} />
        <InfoRow label='Mô tả tin báo' value={suCo.moTaTinBao} />
      </CardContent>
    </Card>
  )
}

function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  return (
    <div className='flex items-start justify-between gap-4 border-b py-1.5 last:border-0'>
      <span className='shrink-0 text-muted-foreground'>{label}</span>
      <span className='text-right font-medium'>{value}</span>
    </div>
  )
}
