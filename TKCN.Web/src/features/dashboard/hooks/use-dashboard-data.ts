import { useMemo } from 'react'
import type { SuCoKhanNguy } from '@/features/su-co-khan-nguy/api'
import { useDanhSachSuCoKhanNguyQuery } from '@/features/su-co-khan-nguy/hooks/use-su-co-khan-nguy'

export type ThangDiem = { thang: string; soLuong: number }
export type MucDoDiem = { mucDo: string; soLuong: number }

export type DashboardData = {
  tongSoSuCo: number
  soDaTinhVungTimKiem: number
  soChuaTinhVungTimKiem: number
  tongNguoiBiAnhHuong: number
  soSuCo30NgayQua: number
  theoThang: ThangDiem[]
  theoMucDo: MucDoDiem[]
  ganDay: SuCoKhanNguy[]
}

const SO_THANG_HIEN_THI = 6
const SO_MUC_DO_TOI_DA = 6
const SO_SU_CO_GAN_DAY = 6
const MOT_NGAY_MS = 24 * 60 * 60 * 1000

// Dashboard KHÔNG có API riêng — tự tính hết từ danh sách sự cố đã có sẵn
// (GET /api/su-co, đã dùng ở trang Sự cố khẩn nguy) để khỏi phải thêm endpoint thống kê
// chỉ để phục vụ vài con số/biểu đồ có thể suy ra thẳng từ dữ liệu đang có trên client.
export function useDashboardData() {
  const query = useDanhSachSuCoKhanNguyQuery()

  const data = useMemo<DashboardData | undefined>(
    () => (query.data ? tinhDashboardData(query.data) : undefined),
    [query.data]
  )

  return { data, isLoading: query.isLoading, isError: query.isError }
}

function tinhDashboardData(danhSach: SuCoKhanNguy[]): DashboardData {
  const tongSoSuCo = danhSach.length
  const soDaTinhVungTimKiem = danhSach.filter((s) => s.coVungTimKiem).length

  const tongNguoiBiAnhHuong = danhSach.reduce(
    (tong, s) => tong + (s.soHanhKhach ?? 0) + (s.soPhiHanhDoan ?? 0),
    0
  )

  const nguong30Ngay = Date.now() - 30 * MOT_NGAY_MS
  const soSuCo30NgayQua = danhSach.filter((s) => {
    const thoiDiem = layThoiDiemThamChieu(s)
    return thoiDiem != null && thoiDiem.getTime() >= nguong30Ngay
  }).length

  return {
    tongSoSuCo,
    soDaTinhVungTimKiem,
    soChuaTinhVungTimKiem: tongSoSuCo - soDaTinhVungTimKiem,
    tongNguoiBiAnhHuong,
    soSuCo30NgayQua,
    theoThang: tinhTheoThang(danhSach),
    theoMucDo: tinhTheoMucDo(danhSach),
    // BE trả sẵn OrderByDescending(Id) -> phần tử đầu danh sách đã là mới nhất.
    ganDay: danhSach.slice(0, SO_SU_CO_GAN_DAY),
  }
}

// Ưu tiên thời gian xảy ra thực tế (thoiGianXayRa); sự cố chưa nhập trường này thì tạm
// dùng lúc tạo bản ghi (createdAt) để vẫn có 1 mốc thời gian tương đối cho biểu đồ/thống
// kê "gần đây" thay vì loại hẳn ra khỏi thống kê.
function layThoiDiemThamChieu(s: SuCoKhanNguy): Date | null {
  const raw = s.thoiGianXayRa ?? s.createdAt
  if (!raw) return null
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? null : date
}

function tinhTheoThang(danhSach: SuCoKhanNguy[]): ThangDiem[] {
  const now = new Date()
  const thangs: ThangDiem[] = []

  // 6 tháng gần nhất kể cả tháng hiện tại, xếp cũ -> mới để đọc biểu đồ tự nhiên trái
  // sang phải (mới nhất luôn ở bên phải).
  for (let i = SO_THANG_HIEN_THI - 1; i >= 0; i--) {
    const moc = new Date(now.getFullYear(), now.getMonth() - i, 1)
    thangs.push({
      thang: `Th${moc.getMonth() + 1}/${moc.getFullYear() % 100}`,
      soLuong: 0,
    })
  }

  for (const suCo of danhSach) {
    const thoiDiem = layThoiDiemThamChieu(suCo)
    if (!thoiDiem) continue

    const soThangCach =
      (now.getFullYear() - thoiDiem.getFullYear()) * 12 +
      (now.getMonth() - thoiDiem.getMonth())
    if (soThangCach < 0 || soThangCach >= SO_THANG_HIEN_THI) continue

    thangs[SO_THANG_HIEN_THI - 1 - soThangCach].soLuong += 1
  }

  return thangs
}

function tinhTheoMucDo(danhSach: SuCoKhanNguy[]): MucDoDiem[] {
  const dem = new Map<string, number>()
  for (const suCo of danhSach) {
    const mucDo = suCo.mucDoSuCo?.trim() || 'Chưa xác định'
    dem.set(mucDo, (dem.get(mucDo) ?? 0) + 1)
  }

  const sapXep = [...dem.entries()].sort((a, b) => b[1] - a[1])

  if (sapXep.length <= SO_MUC_DO_TOI_DA) {
    return sapXep.map(([mucDo, soLuong]) => ({ mucDo, soLuong }))
  }

  // mucDoSuCo là text tự nhập (không phải enum cố định) nên có thể phát sinh rất nhiều
  // giá trị khác nhau — gộp phần đuôi vào "Khác" thay vì vẽ hàng chục thanh nhỏ không đọc
  // được gì (quá ~7 lớp có ý nghĩa thì nên gộp, xem dataviz skill/choosing-a-form).
  const topDau = sapXep.slice(0, SO_MUC_DO_TOI_DA - 1)
  const conLai = sapXep.slice(SO_MUC_DO_TOI_DA - 1)
  const tongConLai = conLai.reduce((tong, [, soLuong]) => tong + soLuong, 0)

  return [
    ...topDau.map(([mucDo, soLuong]) => ({ mucDo, soLuong })),
    { mucDo: 'Khác', soLuong: tongConLai },
  ]
}
