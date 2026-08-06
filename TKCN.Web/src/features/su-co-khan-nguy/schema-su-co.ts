import { z } from 'zod'
import type { SuCoKhanNguy } from './api'

// Khớp SuCoKhanNguyController.SuCoKhanNguyRequest phía TKCN.Api. Không dùng z.coerce
// cho field số — Input số tự convert string -> number ở onChange (xem
// lib/to-number-on-change.ts), giữ input/output type của schema đồng nhất.
export const suCoKhanNguySchema = z.object({
  tenSuCo: z.string().min(1, 'Vui lòng nhập tên sự cố.'),
  tenChuyenBay: z.string().optional(),
  mucDoSuCo: z.string().optional(),
  doCao: z.number().optional(),
  huongBay: z.number().optional(),
  vanToc: z.number().optional(),
  diemKhoiHanh: z.string().optional(),
  diemDen: z.string().optional(),
  duongBay: z.string().optional(),
  loaiTauBay: z.string().optional(),
  dangBa: z.string().optional(),
  mauSacTauBay: z.string().optional(),
  hangHangKhong: z.string().optional(),
  lkpLat: z.number().min(-90).max(90).optional(),
  lkpLon: z.number().min(-180).max(180).optional(),
  diaDiemSuCo: z.string().optional(),
  // datetime-local input -> "YYYY-MM-DDTHH:mm", time input -> "HH:mm". Giữ nguyên
  // string thô ở đây, chuẩn hoá seconds trước khi gửi API (xem su-co-khan-nguy-form.tsx)
  // vì .NET TimeOnly converter mặc định yêu cầu đủ "HH:mm:ss".
  thoiGianXayRa: z.string().optional(),
  gioCatCanh: z.string().optional(),
  gioDuKienHaCanh: z.string().optional(),
  chiTietSuCo: z.string().optional(),
  dieuKienKhiTuong: z.string().optional(),
  diaHinh: z.string().optional(),
  moTaTinBao: z.string().optional(),
  nguonTinBao: z.string().optional(),
  yDinhToLai: z.string().optional(),
  soHanhKhach: z.number().optional(),
  soPhiHanhDoan: z.number().optional(),
  sanBayDuBi: z.string().optional(),
})

export type SuCoKhanNguyFormValues = z.infer<typeof suCoKhanNguySchema>

export const suCoKhanNguyDefaultValues: SuCoKhanNguyFormValues = {
  tenSuCo: '',
}

// API trả string | null cho field text, form dùng string | undefined (optional) — và
// datetime-local input cần đúng độ dài "YYYY-MM-DDTHH:mm" (16 ký tự).
export function suCoToFormValues(suCo: SuCoKhanNguy): SuCoKhanNguyFormValues {
  return {
    tenSuCo: suCo.tenSuCo,
    tenChuyenBay: suCo.tenChuyenBay ?? undefined,
    mucDoSuCo: suCo.mucDoSuCo ?? undefined,
    doCao: suCo.doCao ?? undefined,
    huongBay: suCo.huongBay ?? undefined,
    vanToc: suCo.vanToc ?? undefined,
    diemKhoiHanh: suCo.diemKhoiHanh ?? undefined,
    diemDen: suCo.diemDen ?? undefined,
    duongBay: suCo.duongBay ?? undefined,
    loaiTauBay: suCo.loaiTauBay ?? undefined,
    dangBa: suCo.dangBa ?? undefined,
    mauSacTauBay: suCo.mauSacTauBay ?? undefined,
    hangHangKhong: suCo.hangHangKhong ?? undefined,
    lkpLat: suCo.lkpLat ?? undefined,
    lkpLon: suCo.lkpLon ?? undefined,
    diaDiemSuCo: suCo.diaDiemSuCo ?? undefined,
    thoiGianXayRa: suCo.thoiGianXayRa?.slice(0, 16) ?? undefined,
    gioCatCanh: suCo.gioCatCanh ?? undefined,
    gioDuKienHaCanh: suCo.gioDuKienHaCanh ?? undefined,
    chiTietSuCo: suCo.chiTietSuCo ?? undefined,
    dieuKienKhiTuong: suCo.dieuKienKhiTuong ?? undefined,
    diaHinh: suCo.diaHinh ?? undefined,
    moTaTinBao: suCo.moTaTinBao ?? undefined,
    nguonTinBao: suCo.nguonTinBao ?? undefined,
    yDinhToLai: suCo.yDinhToLai ?? undefined,
    soHanhKhach: suCo.soHanhKhach ?? undefined,
    soPhiHanhDoan: suCo.soPhiHanhDoan ?? undefined,
    sanBayDuBi: suCo.sanBayDuBi ?? undefined,
  }
}
