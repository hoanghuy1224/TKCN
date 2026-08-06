import type { Feature } from 'geojson'
import {
  ArrowLeft,
  FileDown,
  PanelRightClose,
  PanelRightOpen,
  Plus,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import type { SuCoKhanNguy } from '../api'
import { mauMucDo } from '../lib/muc-do-mau'
import { SuCoInfoCard } from './su-co-info-card'

type SuCoPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  danhSachSuCo: SuCoKhanNguy[] | undefined
  isLoading: boolean
  selectedSuCo: SuCoKhanNguy | undefined
  khuVucFeature: Feature | null | undefined
  onSelect: (id: number) => void
  onBackToList: () => void
  onOpenCreate: () => void
  onOpenEdit: () => void
  onOpenDelete: () => void
  onOpenVeVungTimKiem: () => void
  onExportPdf: () => void
}

// Sidebar THẬT bên phải bản đồ (chiếm không gian layout — flex sibling của bản đồ trong
// index.tsx — không phải card nổi đè lên bản đồ) — 2 chế độ: danh sách sự cố (mặc định)
// hoặc chi tiết 1 sự cố đã chọn kèm hành động (Sửa/Xoá/Vẽ vùng tìm kiếm). Đóng/mở được
// để nhường chỗ nhìn bản đồ khi cần.
export function SuCoPanel({
  open,
  onOpenChange,
  danhSachSuCo,
  isLoading,
  selectedSuCo,
  khuVucFeature,
  onSelect,
  onBackToList,
  onOpenCreate,
  onOpenEdit,
  onOpenDelete,
  onOpenVeVungTimKiem,
  onExportPdf,
}: SuCoPanelProps) {
  if (!open) {
    return (
      <div className='flex h-full w-12 flex-col items-center border-s bg-background pt-3'>
        <Button
          size='icon'
          variant='ghost'
          onClick={() => onOpenChange(true)}
          aria-label='Mở panel sự cố'
        >
          <PanelRightOpen className='size-4' />
        </Button>
      </div>
    )
  }

  const collapseButton = (
    <Button
      size='icon'
      variant='ghost'
      onClick={() => onOpenChange(false)}
      aria-label='Đóng panel'
    >
      <PanelRightClose className='size-4' />
    </Button>
  )

  if (selectedSuCo) {
    return (
      <div className='flex h-full w-96 flex-col border-s bg-background'>
        <div className='flex items-center justify-between border-b px-3 py-2'>
          <Button variant='ghost' size='sm' onClick={onBackToList}>
            <ArrowLeft className='size-4' /> Danh sách sự cố
          </Button>
          {collapseButton}
        </div>
        <div className='flex flex-1 flex-col gap-3 overflow-y-auto p-3'>
          <SuCoInfoCard suCo={selectedSuCo} />

          {khuVucFeature && (
            <Badge variant='secondary' className='w-fit'>
              Đã có vùng tìm kiếm
            </Badge>
          )}

          <div className='flex flex-col gap-2'>
            <Button onClick={onOpenVeVungTimKiem}>
              {khuVucFeature ? 'Tính lại vùng tìm kiếm' : 'Vẽ vùng tìm kiếm'}
            </Button>
            <Button
              variant='outline'
              onClick={onExportPdf}
              disabled={!khuVucFeature}
              title={
                khuVucFeature
                  ? undefined
                  : 'Cần tính vùng tìm kiếm trước khi xuất báo cáo.'
              }
            >
              <FileDown className='size-4' /> Xuất báo cáo PDF
            </Button>
            <Button variant='outline' onClick={onOpenEdit}>
              Sửa thông tin
            </Button>
            <Button variant='destructive' onClick={onOpenDelete}>
              Xoá sự cố
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='flex h-full w-80 flex-col border-s bg-background'>
      <div className='flex items-center justify-between border-b px-3 py-2'>
        <span className='text-sm font-semibold'>Sự cố khẩn nguy</span>
        <div className='flex items-center gap-1'>
          <Button size='sm' onClick={onOpenCreate}>
            <Plus className='size-4' /> Thêm mới
          </Button>
          {collapseButton}
        </div>
      </div>

      <div className='flex-1 overflow-hidden p-3'>
        {isLoading && <Skeleton className='h-40 w-full' />}

        {!isLoading && danhSachSuCo?.length === 0 && (
          <p className='text-sm text-muted-foreground'>Chưa có sự cố nào.</p>
        )}

        {!isLoading && danhSachSuCo && danhSachSuCo.length > 0 && (
          <ScrollArea className='h-full'>
            <div className='flex flex-col gap-1 pe-2'>
              {danhSachSuCo.map((suCo) => (
                <button
                  key={suCo.id}
                  type='button'
                  onClick={() => onSelect(suCo.id)}
                  className='flex items-start gap-2 rounded-md px-2 py-2 text-start hover:bg-accent'
                >
                  <span
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${mauMucDo(suCo.mucDoSuCo).dot}`}
                    aria-hidden
                  />
                  <span className='flex flex-col items-start'>
                    <span className='text-sm font-medium'>
                      {suCo.tenSuCo}
                    </span>
                    <span className='text-xs text-muted-foreground'>
                      {suCo.mucDoSuCo ?? 'Chưa xác định mức độ'}
                      {suCo.lkpLat == null && ' · Chưa có LKP'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  )
}
