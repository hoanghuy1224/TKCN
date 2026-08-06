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
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { MapLayerConfig } from '../data/layers'

type LayerTogglePanelProps = {
  layers: MapLayerConfig[]
  visibleLayers: Record<string, boolean>
  onToggle: (layerId: string, visible: boolean) => void
}

// Panel nổi góc trên-phải bản đồ, cho phép bật/tắt hiển thị từng lớp dữ liệu
// bằng Switch của shadcn/ui để đồng bộ giao diện với các trang khác. Thu gọn
// được (chỉ còn thanh tiêu đề) để nhường chỗ nhìn bản đồ khi không cần chỉnh layer.
export function LayerTogglePanel({
  layers,
  visibleLayers,
  onToggle,
}: LayerTogglePanelProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <Card className='absolute top-4 right-4 z-[1000] w-56 gap-3 py-3 shadow-lg'>
      <CardHeader className='px-3'>
        <CardTitle className='text-sm'>Lớp bản đồ</CardTitle>
        <CardAction>
          <Button
            size='icon'
            variant='ghost'
            className='size-6'
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Mở rộng lớp bản đồ' : 'Thu gọn lớp bản đồ'}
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
        <CardContent className='flex flex-col gap-2.5 px-3'>
          {layers.map((layer) => (
            <div
              key={layer.id}
              className='flex items-center justify-between gap-2'
            >
              <Label
                htmlFor={`layer-${layer.id}`}
                className='text-sm font-normal'
              >
                {layer.label}
              </Label>
              <Switch
                id={`layer-${layer.id}`}
                checked={visibleLayers[layer.id] ?? false}
                onCheckedChange={(checked) => onToggle(layer.id, checked)}
              />
            </div>
          ))}
        </CardContent>
      )}
    </Card>
  )
}
