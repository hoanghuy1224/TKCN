import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type DraggablePanelProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  className?: string
}

// Sidebar menu chính của app rộng 16rem = 256px (xem SIDEBAR_WIDTH trong
// components/ui/sidebar.tsx) và dùng z-10 — panel này z-40 (cao hơn) nên nếu x < 256,
// panel sẽ đè thẳng lên sidebar lúc mới mở, khiến người dùng nhầm lẫn không biết bản đồ
// bắt đầu từ đâu (và có thể click nhầm vào panel/sidebar thay vì bản đồ phía sau). Đặt
// x đủ lớn để luôn nằm trong vùng bản đồ, tránh hẳn vùng sidebar.
const INITIAL_POSITION = { x: 300, y: 96 }

// Panel nổi kéo-thả được (không phải Dialog/modal) — KHÔNG có overlay che bản đồ, để
// người dùng vừa mở panel "Vẽ vùng tìm kiếm" vừa click thẳng lên bản đồ chấm điểm mà
// không cần đóng/mở lại panel. Kéo bằng thanh tiêu đề, tự triển khai bằng Pointer Events
// (không thêm thư viện ngoài chỉ cho 1 tương tác kéo-thả đơn giản).
//
// Luôn render component (điều khiển hiện/ẩn qua `open`, không unmount) để vị trí kéo
// được giữ nguyên giữa các lần đóng/mở.
export function DraggablePanel({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: DraggablePanelProps) {
  const [position, setPosition] = useState(INITIAL_POSITION)
  const dragState = useRef<{
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    // Bỏ qua nếu bấm vào nút (nút Đóng) trong thanh tiêu đề — nếu không,
    // setPointerCapture ở dưới sẽ "nuốt" mất sự kiện click của nút, khiến nút Đóng
    // không bấm được.
    if ((e.target as HTMLElement).closest('button')) return

    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: position.x,
      originY: position.y,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragState.current) return
    setPosition({
      x: dragState.current.originX + (e.clientX - dragState.current.startX),
      y: dragState.current.originY + (e.clientY - dragState.current.startY),
    })
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    dragState.current = null
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  if (!open) return null

  return (
    <div
      className={cn(
        // z-40, KHÔNG cao hơn: mọi popup Radix (Select/Popover/Dialog/Sheet) trong
        // design system này đều dùng z-50 cho phần nội dung portal — nếu panel này cao
        // hơn 50, dropdown Select bên trong nó (vd chọn "Tên đường bay") sẽ bị render
        // ẨN PHÍA SAU panel (list dropdown portal ra document.body, không phải con thật
        // sự của panel nên không tự "nổi lên trên" theo DOM order).
        'fixed z-40 w-[26rem] max-w-[calc(100vw-2rem)] rounded-lg border bg-background shadow-2xl',
        className
      )}
      style={{ left: position.x, top: position.y }}
    >
      <div
        className='flex cursor-move items-center justify-between rounded-t-lg border-b bg-muted/50 px-4 py-2 select-none'
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div>
          <p className='text-sm font-semibold'>{title}</p>
          {description && (
            <p className='text-xs text-muted-foreground'>{description}</p>
          )}
        </div>
        <button
          type='button'
          onClick={onClose}
          className='rounded p-1 hover:bg-accent'
          aria-label='Đóng'
        >
          <XIcon className='size-4' />
        </button>
      </div>

      <div className='max-h-[70vh] overflow-y-auto p-4'>{children}</div>

      {footer && (
        <div className='flex justify-end gap-2 border-t px-4 py-3'>
          {footer}
        </div>
      )}
    </div>
  )
}
