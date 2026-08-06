import { AxiosError } from 'axios'
import type { Feature } from 'geojson'
import { apiClient } from '@/lib/api-client'

// Khớp SuCoKhanNguyController.SuCoKhanNguyDto phía TKCN.Api (camelCase do
// ASP.NET Core mặc định serialize JSON theo camelCase).
export interface SuCoKhanNguy {
  id: number
  tenSuCo: string
  tenChuyenBay: string | null
  mucDoSuCo: string | null
  doCao: number | null
  huongBay: number | null
  vanToc: number | null
  diemKhoiHanh: string | null
  diemDen: string | null
  duongBay: string | null
  loaiTauBay: string | null
  dangBa: string | null
  mauSacTauBay: string | null
  hangHangKhong: string | null
  lkpLat: number | null
  lkpLon: number | null
  diaDiemSuCo: string | null
  thoiGianXayRa: string | null
  gioCatCanh: string | null
  gioDuKienHaCanh: string | null
  chiTietSuCo: string | null
  dieuKienKhiTuong: string | null
  diaHinh: string | null
  moTaTinBao: string | null
  nguonTinBao: string | null
  yDinhToLai: string | null
  soHanhKhach: number | null
  soPhiHanhDoan: number | null
  sanBayDuBi: string | null
  createdAt: string | null
  updatedAt: string | null
  /** Đã tính vùng tìm kiếm hay chưa — BE tính sẵn (xem SuCoKhanNguyController.ToDto). */
  coVungTimKiem: boolean
}

export async function getDanhSachSuCoKhanNguy() {
  const { data } = await apiClient.get<SuCoKhanNguy[]>('/api/su-co')
  return data
}

// Request tạo/sửa sự cố — khớp SuCoKhanNguyController.SuCoKhanNguyRequest.
// coVungTimKiem là giá trị BE tự tính khi trả về, không phải field người dùng nhập.
export type SuCoKhanNguyRequest = Omit<
  SuCoKhanNguy,
  'id' | 'createdAt' | 'updatedAt' | 'coVungTimKiem'
>

export async function createSuCoKhanNguy(request: SuCoKhanNguyRequest) {
  const { data } = await apiClient.post<SuCoKhanNguy>('/api/su-co', request)
  return data
}

export async function updateSuCoKhanNguy(
  id: number,
  request: SuCoKhanNguyRequest
) {
  const { data } = await apiClient.put<SuCoKhanNguy>(
    `/api/su-co/${id}`,
    request
  )
  return data
}

export async function deleteSuCoKhanNguy(id: number) {
  await apiClient.delete(`/api/su-co/${id}`)
}

// 404 nghĩa là sự cố này chưa từng được tính vùng tìm kiếm — đây là trạng thái
// bình thường (không phải lỗi), nên trả về null thay vì throw để component
// không cần phân biệt "lỗi thật" với "chưa có dữ liệu".
export async function getKhuVucTimKiem(id: number) {
  try {
    const { data } = await apiClient.get<Feature>(
      `/api/su-co/${id}/khu-vuc-tim-kiem`
    )
    return data
  } catch (error) {
    if (error instanceof AxiosError && error.response?.status === 404) {
      return null
    }
    throw error
  }
}

export type ToaDoRequest = { lat: number; lon: number }

// Khớp SuCoKhanNguyController.TinhVungTimKiemRequest — chỉ còn phương pháp "theo hai
// điểm" (đã bỏ "theo đường bay").
export type TinhVungTimKiemRequest = {
  diemLkp: ToaDoRequest
  diemDen: ToaDoRequest
  moRongNM: 10 | 15
}

export async function postTinhVungTimKiem(
  id: number,
  request: TinhVungTimKiemRequest
) {
  const { data } = await apiClient.post<Feature>(
    `/api/su-co/${id}/khu-vuc-tim-kiem`,
    request
  )
  return data
}
