import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { MapLayerConfig } from '../data/layers'

// Panel chú giải góc dưới-trái: liệt kê màu/icon tương ứng với style thật sự
// đang vẽ trên bản đồ (marker tròn cho điểm, nét đứt cho đường, ô tô mờ có viền cho vùng).
// Thu gọn được (chỉ còn thanh tiêu đề) để nhường chỗ nhìn bản đồ khi không cần xem chú giải.
export function MapLegend({ layers }: { layers: MapLayerConfig[] }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <Card className='absolute bottom-4 left-4 z-[1000] w-60 gap-3 py-3 shadow-lg'>
      <CardHeader className='px-3'>
        <CardTitle className='text-sm'>Chú giải</CardTitle>
        <CardAction>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Mở rộng chú giải' : 'Thu gọn chú giải'}
          >
            {collapsed ? (
              <ChevronDown className='size-4' />
            ) : (
              <ChevronUp className='size-4' />
            )}
          </Button>
        </CardAction>
      </CardHeader>
      {!collapsed && (
        <CardContent className='flex flex-col gap-2 px-3'>
          {layers.map((layer) => (
            <div key={layer.id} className='flex items-center gap-2.5 text-sm'>
              <LegendSwatch layer={layer} />
              <span>{layer.label}</span>
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  )
}

function LegendSwatch({ layer }: { layer: MapLayerConfig }) {
  if (layer.kind === 'point') {
    return (
      <span
        className='inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white shadow'
        style={{ backgroundColor: layer.color }}
      />
    )
  }

  if (layer.kind === 'line') {
    return (
      <svg width='20' height='10' className='shrink-0'>
        <line
          x1='0'
          y1='5'
          x2='20'
          y2='5'
          stroke={layer.color}
          strokeWidth='2.5'
          strokeDasharray='4 3'
        />
      </svg>
    )
  }

  return (
    <span
      className='inline-block h-3.5 w-5 shrink-0 rounded-sm border'
      style={{ backgroundColor: `${layer.color}33`, borderColor: layer.color }}
    />
  )
}
