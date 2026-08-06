import type { UseFormReturn } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  createSuCoKhanNguy,
  updateSuCoKhanNguy,
  type SuCoKhanNguy,
  type SuCoKhanNguyRequest,
} from '../api'
import { toNumberOnChange } from '../lib/to-number-on-change'
import type { SuCoKhanNguyFormValues } from '../schema-su-co'

type SuCoKhanNguyFormProps = {
  // Nâng lên component cha (index.tsx) thay vì tự tạo bằng useForm() ở đây — để giá trị
  // đã nhập KHÔNG mất khi Sheet chứa form này phải đóng tạm thời lúc người dùng bấm
  // "Chọn trên bản đồ" (Sheet là modal, che bản đồ nên phải đóng mới chấm điểm được).
  form: UseFormReturn<SuCoKhanNguyFormValues>
  onPickOnMap: () => void
  onSuccess: (suCo: SuCoKhanNguy) => void
  onCancel: () => void
} & ({ mode: 'create' } | { mode: 'edit'; suCoId: number })

// Form dùng chung cho "Thêm sự cố mới" và "Sửa thông tin" — nhúng trong Sheet ở bản đồ
// chính (su-co-panel.tsx), không tự điều hướng trang mà gọi onSuccess/onCancel để
// component cha (giữ state selectedId, đóng Sheet) tự quyết định làm gì tiếp theo.
export function SuCoKhanNguyForm(props: SuCoKhanNguyFormProps) {
  const queryClient = useQueryClient()
  const { form } = props

  const mutation = useMutation({
    mutationFn: (values: SuCoKhanNguyFormValues) => {
      const request = toRequest(values)
      return props.mode === 'create'
        ? createSuCoKhanNguy(request)
        : updateSuCoKhanNguy(props.suCoId, request)
    },
    onSuccess: (suCo) => {
      toast.success(
        props.mode === 'create' ? 'Đã tạo sự cố mới.' : 'Đã cập nhật sự cố.'
      )
      queryClient.invalidateQueries({ queryKey: ['su-co-khan-nguy'] })
      props.onSuccess(suCo)
    },
  })

  function onSubmit(values: SuCoKhanNguyFormValues) {
    mutation.mutate(values)
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
        <Card>
          <CardHeader>
            <CardTitle>Thông tin cơ bản</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-2'>
            <FormField
              control={form.control}
              name='tenSuCo'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Tên sự cố *</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <TextField
              control={form.control}
              name='mucDoSuCo'
              label='Mức độ sự cố'
              placeholder='VD: Khẩn cấp, Trung bình...'
            />
            <FormField
              control={form.control}
              name='thoiGianXayRa'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thời gian xảy ra</FormLabel>
                  <FormControl>
                    <Input
                      type='datetime-local'
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <TextField
              control={form.control}
              name='diaDiemSuCo'
              label='Địa điểm sự cố'
              className='sm:col-span-2'
            />
            <TextField control={form.control} name='diaHinh' label='Địa hình' />
            <TextField
              control={form.control}
              name='dieuKienKhiTuong'
              label='Điều kiện khí tượng'
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Thông tin chuyến bay</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-2'>
            <TextField
              control={form.control}
              name='tenChuyenBay'
              label='Tên chuyến bay'
            />
            <TextField
              control={form.control}
              name='hangHangKhong'
              label='Hãng hàng không'
            />
            <TextField
              control={form.control}
              name='loaiTauBay'
              label='Loại tàu bay'
            />
            <TextField control={form.control} name='dangBa' label='Đăng bạ' />
            <TextField
              control={form.control}
              name='mauSacTauBay'
              label='Màu sắc tàu bay'
            />
            <TextField
              control={form.control}
              name='sanBayDuBi'
              label='Sân bay dự bị'
            />
            <TextField
              control={form.control}
              name='diemKhoiHanh'
              label='Điểm khởi hành'
            />
            <TextField control={form.control} name='diemDen' label='Điểm đến' />
            <TextField
              control={form.control}
              name='duongBay'
              label='Đường bay'
            />

            <FormField
              control={form.control}
              name='doCao'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Độ cao (m)</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='vanToc'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vận tốc (km/h)</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='huongBay'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hướng bay (độ)</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='gioCatCanh'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Giờ cất cánh</FormLabel>
                  <FormControl>
                    <Input type='time' {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='gioDuKienHaCanh'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Giờ dự kiến hạ cánh</FormLabel>
                  <FormControl>
                    <Input type='time' {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='soHanhKhach'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Số hành khách</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='soPhiHanhDoan'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Số phi hành đoàn</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Toạ độ LKP</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-2'>
            <p className='text-sm text-muted-foreground sm:col-span-2'>
              Có thể để trống nếu chưa xác định. Nhập trực tiếp toạ độ hoặc bấm
              "Chọn trên bản đồ" để chấm điểm.
            </p>
            <FormField
              control={form.control}
              name='lkpLat'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vĩ độ (lat)</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      step='any'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='lkpLon'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kinh độ (lon)</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      step='any'
                      {...field}
                      value={field.value ?? ''}
                      onChange={toNumberOnChange(field)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className='sm:col-span-2'>
              <Button
                type='button'
                variant='outline'
                onClick={props.onPickOnMap}
              >
                <MapPin className='size-4' /> Chọn trên bản đồ
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Chi tiết & nguồn tin</CardTitle>
          </CardHeader>
          <CardContent className='grid gap-4'>
            <TextField
              control={form.control}
              name='nguonTinBao'
              label='Nguồn tin báo'
            />
            <TextareaField
              control={form.control}
              name='moTaTinBao'
              label='Mô tả tin báo'
            />
            <TextareaField
              control={form.control}
              name='chiTietSuCo'
              label='Chi tiết sự cố'
            />
            <TextareaField
              control={form.control}
              name='yDinhToLai'
              label='Ý định tổ lái'
            />
          </CardContent>
        </Card>

        <div className='flex justify-end gap-2'>
          <Button type='button' variant='outline' onClick={props.onCancel}>
            Huỷ
          </Button>
          <Button type='submit' disabled={mutation.isPending}>
            {mutation.isPending ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </div>
      </form>
    </Form>
  )
}

// Helper field text/textarea dùng chung để giảm lặp lại boilerplate FormField cho
// 15+ field kiểu string tuỳ chọn của form này.
type FieldHelperProps = {
  control: UseFormReturn<SuCoKhanNguyFormValues>['control']
  name: keyof SuCoKhanNguyFormValues & string
  label: string
  placeholder?: string
  className?: string
}

function TextField({
  control,
  name,
  label,
  placeholder,
  className,
}: FieldHelperProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...field}
              value={typeof field.value === 'string' ? field.value : ''}
              placeholder={placeholder}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function TextareaField({ control, name, label, className }: FieldHelperProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Textarea
              {...field}
              value={typeof field.value === 'string' ? field.value : ''}
              rows={3}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

// .NET TimeOnly converter mặc định yêu cầu đủ "HH:mm:ss" — input type='time' chỉ cho
// "HH:mm" nên phải tự thêm ":00" trước khi gửi API.
function normalizeTime(value?: string) {
  if (!value) return undefined
  return /^\d{2}:\d{2}$/.test(value) ? `${value}:00` : value
}

function toRequest(values: SuCoKhanNguyFormValues): SuCoKhanNguyRequest {
  return {
    ...values,
    tenChuyenBay: values.tenChuyenBay ?? null,
    mucDoSuCo: values.mucDoSuCo ?? null,
    doCao: values.doCao ?? null,
    huongBay: values.huongBay ?? null,
    vanToc: values.vanToc ?? null,
    diemKhoiHanh: values.diemKhoiHanh ?? null,
    diemDen: values.diemDen ?? null,
    duongBay: values.duongBay ?? null,
    loaiTauBay: values.loaiTauBay ?? null,
    dangBa: values.dangBa ?? null,
    mauSacTauBay: values.mauSacTauBay ?? null,
    hangHangKhong: values.hangHangKhong ?? null,
    lkpLat: values.lkpLat ?? null,
    lkpLon: values.lkpLon ?? null,
    diaDiemSuCo: values.diaDiemSuCo ?? null,
    thoiGianXayRa: values.thoiGianXayRa ?? null,
    gioCatCanh: normalizeTime(values.gioCatCanh) ?? null,
    gioDuKienHaCanh: normalizeTime(values.gioDuKienHaCanh) ?? null,
    chiTietSuCo: values.chiTietSuCo ?? null,
    dieuKienKhiTuong: values.dieuKienKhiTuong ?? null,
    diaHinh: values.diaHinh ?? null,
    moTaTinBao: values.moTaTinBao ?? null,
    nguonTinBao: values.nguonTinBao ?? null,
    yDinhToLai: values.yDinhToLai ?? null,
    soHanhKhach: values.soHanhKhach ?? null,
    soPhiHanhDoan: values.soPhiHanhDoan ?? null,
    sanBayDuBi: values.sanBayDuBi ?? null,
  }
}
