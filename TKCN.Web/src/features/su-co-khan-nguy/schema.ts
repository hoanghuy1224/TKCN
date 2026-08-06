import { z } from 'zod'
import type { Feature } from 'geojson'

const toaDoSchema = z.object({ lat: z.number(), lon: z.number() })

// Chỉ còn phương pháp "theo hai điểm" (đã bỏ "theo đường bay" theo yêu cầu — dữ liệu
// đường bay MultiLineStringZ gây phức tạp/lỗi không đáng, "theo hai điểm" đủ dùng thực tế).
export const veVungTimKiemSchema = z
  .object({
    diemLkp: toaDoSchema.optional(),
    diemDen: toaDoSchema.optional(),
    moRongNM: z.union([z.literal(10), z.literal(15)]),
  })
  .superRefine((data, ctx) => {
    if (!data.diemLkp) {
      ctx.addIssue({
        code: 'custom',
        path: ['diemLkp'],
        message: 'Vui lòng chấm điểm LKP trên bản đồ.',
      })
    }
    if (!data.diemDen) {
      ctx.addIssue({
        code: 'custom',
        path: ['diemDen'],
        message: 'Vui lòng chấm điểm đến trên bản đồ.',
      })
    }
  })

export type VeVungTimKiemFormValues = z.infer<typeof veVungTimKiemSchema>

export const veVungTimKiemDefaultValues: VeVungTimKiemFormValues = {
  moRongNM: 10,
}

// Khớp phần properties mà SuCoKhanNguyController.ToFeature trả về (ngoài geometry) —
// dùng để tự điền lại form khi mở "Vẽ vùng tìm kiếm" cho 1 sự cố ĐÃ có vùng tìm kiếm,
// trả lời câu hỏi "muốn vẽ lại vùng cũ thì làm sao": form hiện sẵn y hệt lần tính trước.
type KhuVucTimKiemProperties = {
  moRongHaiBen?: number | null
  toaDoLkpLat?: number | null
  toaDoLkpLon?: number | null
  diemDenD1Lat?: number | null
  diemDenD1Lon?: number | null
}

export function khuVucFeatureToFormValues(
  feature: Feature | null | undefined
): VeVungTimKiemFormValues {
  const props = feature?.properties as KhuVucTimKiemProperties | undefined
  if (!props) return veVungTimKiemDefaultValues

  return {
    diemLkp:
      props.toaDoLkpLat != null && props.toaDoLkpLon != null
        ? { lat: props.toaDoLkpLat, lon: props.toaDoLkpLon }
        : undefined,
    diemDen:
      props.diemDenD1Lat != null && props.diemDenD1Lon != null
        ? { lat: props.diemDenD1Lat, lon: props.diemDenD1Lon }
        : undefined,
    moRongNM: props.moRongHaiBen === 15 ? 15 : 10,
  }
}
