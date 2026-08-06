import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import type { MucDoDiem } from '../hooks/use-dashboard-data'

const CHIEU_CAO_MOI_HANG = 40
const CHIEU_CAO_TOI_THIEU = 160

// So sánh độ lớn giữa các mức độ (không phải phân biệt danh tính nhiều chuỗi) -> 1 màu
// sequential (primary), không cần bảng màu categorical. Nằm ngang vì tên mức độ do người
// dùng tự nhập (text tự do), có thể dài, đọc trên trục dọc dễ hơn trục ngang.
export function MucDoChart({ data }: { data: MucDoDiem[] }) {
  const chieuCao = Math.max(
    CHIEU_CAO_TOI_THIEU,
    data.length * CHIEU_CAO_MOI_HANG
  )

  return (
    <ResponsiveContainer width='100%' height={chieuCao}>
      <BarChart
        data={data}
        layout='vertical'
        margin={{ top: 4, right: 36, left: 4, bottom: 4 }}
      >
        <CartesianGrid horizontal={false} stroke='var(--border)' />
        {/* Trục số ẩn: mọi thanh đều có nhãn giá trị trực tiếp (LabelList) nên trục số chỉ
            lặp lại thông tin đã hiện, giữ biểu đồ gọn hơn (xem dataviz skill/marks-and-anatomy). */}
        <XAxis type='number' allowDecimals={false} hide />
        <YAxis
          type='category'
          dataKey='mucDo'
          width={128}
          stroke='var(--muted-foreground)'
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <Bar dataKey='soLuong' fill='var(--primary)' radius={[0, 4, 4, 0]} maxBarSize={24}>
          <LabelList
            dataKey='soLuong'
            position='right'
            className='fill-foreground text-xs'
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
