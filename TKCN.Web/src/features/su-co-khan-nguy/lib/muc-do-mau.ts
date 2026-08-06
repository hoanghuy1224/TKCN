// Suy ra màu cảnh báo từ chuỗi mức độ sự cố (mucDoSuCo là text tự do nhập ở form, không
// phải enum cố định — xem su-co-khan-nguy-form.tsx) bằng cách dò từ khoá thường gặp.
// Không khớp được từ khoá nào thì trả về màu trung tính, không suy đoán bừa.
type MucDoKey = 'khan-cap' | 'cao' | 'trung-binh' | 'thap' | 'khac'

function phanLoaiMucDo(mucDo: string | null | undefined): MucDoKey {
  if (!mucDo) return 'khac'
  const text = mucDo.toLowerCase()
  if (
    text.includes('khẩn cấp') ||
    text.includes('khẩn nguy') ||
    text.includes('nghiêm trọng')
  )
    return 'khan-cap'
  if (text.includes('cao')) return 'cao'
  if (text.includes('trung bình') || text.includes('vừa')) return 'trung-binh'
  if (text.includes('thấp') || text.includes('nhẹ')) return 'thap'
  return 'khac'
}

const MAU_THEO_MUC_DO: Record<MucDoKey, { dot: string; badge: string }> = {
  'khan-cap': {
    dot: 'bg-red-600',
    badge: 'border-transparent bg-red-600/15 text-red-700 dark:text-red-400',
  },
  cao: {
    dot: 'bg-orange-500',
    badge:
      'border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-400',
  },
  'trung-binh': {
    dot: 'bg-amber-500',
    badge:
      'border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400',
  },
  thap: {
    dot: 'bg-green-600',
    badge:
      'border-transparent bg-green-600/15 text-green-700 dark:text-green-400',
  },
  khac: {
    dot: 'bg-muted-foreground/40',
    badge: 'border-transparent bg-muted text-muted-foreground',
  },
}

export function mauMucDo(mucDo: string | null | undefined) {
  return MAU_THEO_MUC_DO[phanLoaiMucDo(mucDo)]
}
