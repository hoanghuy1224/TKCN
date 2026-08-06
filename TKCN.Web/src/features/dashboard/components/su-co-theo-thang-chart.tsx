import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ThangDiem } from '../hooks/use-dashboard-data'

// Xu hướng theo thời gian, 1 chuỗi duy nhất -> màu sequential (primary của app), không
// cần bảng chú giải (1 chuỗi thì tiêu đề card đã nói rõ đang vẽ gì — xem dataviz skill).
export function SuCoTheoThangChart({ data }: { data: ThangDiem[] }) {
  return (
    <ResponsiveContainer width='100%' height={300}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke='var(--border)' />
        <XAxis
          dataKey='thang'
          stroke='var(--muted-foreground)'
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          stroke='var(--muted-foreground)'
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <Tooltip
          cursor={{ fill: 'var(--muted)' }}
          contentStyle={{
            background: 'var(--popover)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            fontSize: 12,
          }}
          labelStyle={{ color: 'var(--popover-foreground)' }}
          formatter={(value) => [`${value} sự cố`, 'Số sự cố']}
        />
        {/* maxBarSize 24: đúng mức dày tối đa theo mark spec, không lấp đầy hết ô cột */}
        <Bar
          dataKey='soLuong'
          fill='var(--primary)'
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
        >
          <LabelList
            dataKey='soLuong'
            position='top'
            className='fill-foreground text-xs'
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
