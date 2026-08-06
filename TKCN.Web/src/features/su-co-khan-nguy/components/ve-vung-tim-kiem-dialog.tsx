import type { UseFormReturn } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { postTinhVungTimKiem } from '../api'
import type { VeVungTimKiemFormValues } from '../schema'
import { DraggablePanel } from './draggable-panel'
import type { PickTarget } from './su-co-map'

type VeVungTimKiemDialogProps = {
  suCoId: number
  open: boolean
  onOpenChange: (open: boolean) => void
  form: UseFormReturn<VeVungTimKiemFormValues>
  onPickOnMap: (target: PickTarget) => void
  // true khi sự cố ĐÃ có toạ độ LKP nhập ở form sự cố — form.reset() ở component cha
  // (index.tsx) đã điền sẵn diemLkp từ đó, đỡ phải chấm lại. Nút "Chọn trên bản đồ"
  // vẫn LUÔN hiện (kể cả khi đã điền sẵn) để người dùng tự sửa/chấm lại khi cần —
  // vd sự cố quên nhập LKP, hoặc muốn dùng toạ độ khác toạ độ đã nhập. Cờ này chỉ
  // dùng để đổi phần mô tả/ghi chú hiển thị, KHÔNG dùng để ẩn nút chọn trên bản đồ.
  lkpLocked: boolean
}

// Form "Vẽ vùng tìm kiếm" (chỉ còn phương pháp "theo hai điểm") — panel kéo-thả
// (DraggablePanel), KHÔNG phải Dialog/modal, nên không che/khoá bản đồ phía sau: người
// dùng bấm "Chọn trên bản đồ" rồi click thẳng lên bản đồ để chấm điểm, kéo panel này ra
// chỗ khác nếu nó đang che điểm cần chấm.
export function VeVungTimKiemDialog({
  suCoId,
  open,
  onOpenChange,
  form,
  onPickOnMap,
  lkpLocked,
}: VeVungTimKiemDialogProps) {
  const queryClient = useQueryClient()

  const diemLkp = form.watch('diemLkp')
  const diemDen = form.watch('diemDen')

  const mutation = useMutation({
    mutationFn: (values: VeVungTimKiemFormValues) =>
      postTinhVungTimKiem(suCoId, {
        diemLkp: values.diemLkp!,
        diemDen: values.diemDen!,
        moRongNM: values.moRongNM,
      }),
    onSuccess: (feature) => {
      // Ghi thẳng vào cache thay vì invalidate + refetch — đúng yêu cầu "trả về GeoJSON
      // Feature để frontend vẽ ngay".
      queryClient.setQueryData(['khu-vuc-tim-kiem', suCoId], feature)
      toast.success('Đã tính và lưu vùng tìm kiếm.')
      onOpenChange(false)
    },
  })

  function onSubmit(values: VeVungTimKiemFormValues) {
    mutation.mutate(values)
  }

  return (
    <DraggablePanel
      open={open}
      onClose={() => onOpenChange(false)}
      title='Vẽ vùng tìm kiếm'
      description={
        lkpLocked
          ? 'Điểm LKP đã điền sẵn theo toạ độ LKP của sự cố — vẫn có thể bấm "Chọn trên bản đồ" để chấm lại nếu cần. Kéo panel này (giữ thanh tiêu đề) sang chỗ khác nếu nó đang che điểm bạn muốn chấm.'
          : 'Sự cố chưa có toạ độ LKP — chấm điểm LKP và điểm đến trên bản đồ. Kéo panel này (giữ thanh tiêu đề) sang chỗ khác nếu nó đang che điểm bạn muốn chấm.'
      }
      footer={
        <Button
          type='submit'
          form='ve-vung-tim-kiem-form'
          disabled={mutation.isPending}
        >
          {mutation.isPending ? 'Đang tính...' : 'Tính vùng tìm kiếm'}
        </Button>
      }
    >
      <Form {...form}>
        <form
          id='ve-vung-tim-kiem-form'
          onSubmit={form.handleSubmit(onSubmit)}
          className='space-y-4'
        >
          <FormField
            control={form.control}
            name='diemLkp'
            render={() => (
              <FormItem>
                <FormLabel>Điểm LKP</FormLabel>
                <div className='flex items-center gap-2'>
                  <Input
                    readOnly
                    placeholder='Chưa chọn'
                    value={
                      diemLkp
                        ? `${diemLkp.lat.toFixed(4)}, ${diemLkp.lon.toFixed(4)}`
                        : ''
                    }
                  />
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => onPickOnMap('diemLkp')}
                  >
                    Chọn trên bản đồ
                  </Button>
                </div>
                {lkpLocked && (
                  <p className='text-xs text-muted-foreground'>
                    Đã điền sẵn theo toạ độ LKP của sự cố — bấm "Chọn trên bản
                    đồ" nếu muốn chấm lại.
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='diemDen'
            render={() => (
              <FormItem>
                <FormLabel>Điểm đến</FormLabel>
                <div className='flex items-center gap-2'>
                  <Input
                    readOnly
                    placeholder='Chưa chọn'
                    value={
                      diemDen
                        ? `${diemDen.lat.toFixed(4)}, ${diemDen.lon.toFixed(4)}`
                        : ''
                    }
                  />
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => onPickOnMap('diemDen')}
                  >
                    Chọn trên bản đồ
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='moRongNM'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mở rộng (hải lý)</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={(value) => field.onChange(Number(value))}
                    value={String(field.value)}
                    className='flex gap-4'
                  >
                    <label className='flex items-center gap-2 text-sm font-normal'>
                      <RadioGroupItem value='10' /> 10 hải lý (mở 2 đầu)
                    </label>
                    <label className='flex items-center gap-2 text-sm font-normal'>
                      <RadioGroupItem value='15' /> 15 hải lý (mở đầu điểm đến)
                    </label>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </DraggablePanel>
  )
}
