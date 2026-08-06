import type { UseFormReturn } from 'react-hook-form'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { SuCoKhanNguy } from '../api'
import type { SuCoKhanNguyFormValues } from '../schema-su-co'
import { SuCoKhanNguyForm } from './su-co-khan-nguy-form'

type SuCoFormSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: UseFormReturn<SuCoKhanNguyFormValues>
  onPickOnMap: () => void
  onSuccess: (suCo: SuCoKhanNguy) => void
} & ({ mode: 'create' } | { mode: 'edit'; suCoId: number })

// Sheet trượt từ phải chứa form thêm/sửa sự cố — thay cho trang riêng
// /su-co-khan-nguy/moi và /su-co-khan-nguy/$id/sua trước đây, để bản đồ chính vẫn
// hiện phía sau (không phải chuyển trang mất ngữ cảnh bản đồ).
export function SuCoFormSheet(props: SuCoFormSheetProps) {
  const { open, onOpenChange, onSuccess, form, onPickOnMap, ...formProps } =
    props

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='w-full gap-0 overflow-y-auto sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>
            {formProps.mode === 'create'
              ? 'Thêm sự cố khẩn nguy'
              : 'Sửa thông tin sự cố'}
          </SheetTitle>
        </SheetHeader>
        <div className='px-4 pb-4'>
          <SuCoKhanNguyForm
            {...formProps}
            form={form}
            onPickOnMap={onPickOnMap}
            onSuccess={onSuccess}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
