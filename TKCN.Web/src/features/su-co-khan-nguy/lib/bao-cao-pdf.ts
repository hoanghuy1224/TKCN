import type { Feature, MultiPolygon } from 'geojson'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { SuCoKhanNguy } from '../api'
import { computeBearingDegrees, type ToaDo } from './geo-bearing'
import { veSoDoVungTimKiem } from './ve-so-do-vung-tim-kiem'

// Tên font tự nhúng — 3 font chuẩn có sẵn của jsPDF (helvetica/times/courier) chỉ hỗ trợ
// WinAnsiEncoding, KHÔNG có các ký tự tiếng Việt kiểu ế/ố/ạ/ộ/ư/ơ... nên phải nhúng thêm
// font ngoài (xem lib/fonts/noto-sans-base64.ts) mới hiển thị đúng dấu trong PDF.
const FONT_FAMILY = 'NotoSans'

// Font nặng (~2.7MB base64) nên tải bằng dynamic import (KHÔNG import tĩnh ở đầu file) —
// chỉ tải khi người dùng thật sự bấm xuất báo cáo, và chỉ đăng ký 1 lần cho mỗi jsPDF
// instance (addFileToVFS/addFont chỉ cần gọi 1 lần/doc, gọi lại nhiều lần cũng không lỗi
// nhưng không cần thiết).
async function registerVietnameseFont(doc: jsPDF) {
  const { notoSansTtfBase64 } = await import('./fonts/noto-sans-base64')
  doc.addFileToVFS('NotoSans.ttf', notoSansTtfBase64)
  doc.addFont('NotoSans.ttf', FONT_FAMILY, 'normal')
  // Không có sẵn file in đậm riêng — đăng ký trùng file gốc cho style 'bold' để jsPDF/
  // autoTable KHÔNG tự rơi về lại helvetica (mất dấu tiếng Việt) khi có ô/tiêu đề bảng in
  // đậm; đánh đổi là chữ "đậm" trông không đậm hơn chữ thường (chấp nhận được, ưu tiên
  // hiển thị đúng dấu tiếng Việt hơn là đúng độ đậm).
  doc.addFont('NotoSans.ttf', FONT_FAMILY, 'bold')
  doc.setFont(FONT_FAMILY, 'normal')
}

// properties mà SuCoKhanNguyController.ToFeature trả về (xem api.ts/schema.ts) —
// dùng lại đúng nguồn toạ độ LKP/điểm đến đã lưu cho lần tính vùng tìm kiếm hiện hành.
type KhuVucTimKiemProperties = {
  moRongHaiBen?: number | null
  toaDoLkpLat?: number | null
  toaDoLkpLon?: number | null
  diemDenD1Lat?: number | null
  diemDenD1Lon?: number | null
}

const truongThongTinChinh: Array<[string, (s: SuCoKhanNguy) => string]> = [
  ['Tên sự cố', (s) => s.tenSuCo],
  ['Mức độ sự cố', (s) => s.mucDoSuCo ?? '—'],
  ['Tên chuyến bay', (s) => s.tenChuyenBay ?? '—'],
  ['Hãng hàng không', (s) => s.hangHangKhong ?? '—'],
  ['Loại tàu bay', (s) => s.loaiTauBay ?? '—'],
  ['Đăng bạ', (s) => s.dangBa ?? '—'],
  ['Màu sắc tàu bay', (s) => s.mauSacTauBay ?? '—'],
  ['Điểm khởi hành', (s) => s.diemKhoiHanh ?? '—'],
  ['Điểm đến (kế hoạch bay)', (s) => s.diemDen ?? '—'],
  ['Đường bay', (s) => s.duongBay ?? '—'],
  ['Độ cao', (s) => (s.doCao != null ? `${s.doCao} m` : '—')],
  ['Vận tốc', (s) => (s.vanToc != null ? `${s.vanToc} km/h` : '—')],
  ['Hướng bay', (s) => (s.huongBay != null ? `${s.huongBay}°` : '—')],
  ['Thời gian xảy ra', (s) => formatNgayGio(s.thoiGianXayRa)],
  ['Giờ cất cánh', (s) => s.gioCatCanh ?? '—'],
  ['Giờ dự kiến hạ cánh', (s) => s.gioDuKienHaCanh ?? '—'],
  [
    'Toạ độ LKP',
    (s) => (s.lkpLat != null && s.lkpLon != null ? formatToaDo(s.lkpLat, s.lkpLon) : '—'),
  ],
  ['Địa điểm sự cố', (s) => s.diaDiemSuCo ?? '—'],
  ['Địa hình', (s) => s.diaHinh ?? '—'],
  ['Điều kiện khí tượng', (s) => s.dieuKienKhiTuong ?? '—'],
  ['Số hành khách', (s) => (s.soHanhKhach != null ? String(s.soHanhKhach) : '—')],
  ['Số phi hành đoàn', (s) => (s.soPhiHanhDoan != null ? String(s.soPhiHanhDoan) : '—')],
  ['Sân bay dự bị', (s) => s.sanBayDuBi ?? '—'],
  ['Nguồn tin báo', (s) => s.nguonTinBao ?? '—'],
  ['Ý định tổ lái', (s) => s.yDinhToLai ?? '—'],
]

const truongVanBanDai: Array<[string, (s: SuCoKhanNguy) => string]> = [
  ['Chi tiết sự cố', (s) => s.chiTietSuCo ?? '—'],
  ['Mô tả tin báo', (s) => s.moTaTinBao ?? '—'],
]

// Xuất báo cáo PDF khổ A4 cho 1 sự cố khẩn nguy: Phần I toàn bộ thông tin tàu bay lâm
// nạn, Phần II khu vực tìm kiếm (hướng bay hành lang LKP -> điểm đến, toạ độ từng đỉnh đa
// giác, sơ đồ minh hoạ). Chạy hoàn toàn phía client (jsPDF + Canvas tự vẽ sơ đồ) — không
// cần thêm API backend vì mọi dữ liệu cần thiết (sự cố + Feature vùng tìm kiếm) FE đã có
// sẵn từ 2 API đang dùng (GET /api/su-co, GET /api/su-co/{id}/khu-vuc-tim-kiem).
export async function xuatBaoCaoSuCoPdf(suCo: SuCoKhanNguy, khuVucFeature: Feature) {
  const props = (khuVucFeature.properties ?? {}) as KhuVucTimKiemProperties
  const dinhDaGiac = layDinhDaGiac(khuVucFeature)

  const diemLkp = layDiemLkp(suCo, props)
  const diemDen =
    props.diemDenD1Lat != null && props.diemDenD1Lon != null
      ? { lat: props.diemDenD1Lat, lon: props.diemDenD1Lon }
      : null

  if (!diemLkp || !diemDen || dinhDaGiac.length === 0) {
    throw new Error(
      'Thiếu dữ liệu vùng tìm kiếm (toạ độ LKP/điểm đến hoặc đa giác) — tính lại vùng tìm kiếm trước khi xuất báo cáo.'
    )
  }

  const huongBayDo = computeBearingDegrees(diemLkp, diemDen)

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  await registerVietnameseFont(doc)
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 15

  let y = margin
  doc.setFontSize(16)
  doc.setFont(FONT_FAMILY, 'bold')
  doc.text('BÁO CÁO SỰ CỐ KHẨN NGUY HÀNG KHÔNG', pageWidth / 2, y, { align: 'center' })
  y += 8

  doc.setFontSize(11)
  doc.setFont(FONT_FAMILY, 'normal')
  doc.text(`Sự cố: ${suCo.tenSuCo}`, pageWidth / 2, y, { align: 'center' })
  y += 5

  doc.setFontSize(9)
  doc.setTextColor(100)
  doc.text(`Ngày xuất báo cáo: ${new Date().toLocaleString('vi-VN')}`, pageWidth / 2, y, {
    align: 'center',
  })
  doc.setTextColor(0)
  y += 8

  doc.setFontSize(12)
  doc.setFont(FONT_FAMILY, 'bold')
  doc.text('I. THÔNG TIN TÀU BAY LÂM NẠN', margin, y)
  y += 3

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { font: FONT_FAMILY, fontSize: 9, cellPadding: 1.8 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
    body: truongThongTinChinh.map(([label, get]) => [label, get(suCo)]),
  })
  y = getFinalY(doc) + 5

  const coVanBanDai = truongVanBanDai.some(([, get]) => get(suCo) !== '—')
  if (coVanBanDai) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'grid',
      styles: { font: FONT_FAMILY, fontSize: 9, cellPadding: 1.8 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
      body: truongVanBanDai.map(([label, get]) => [label, get(suCo)]),
    })
  }

  // Phần II sang trang mới cho thoáng — tránh bảng toạ độ/sơ đồ bị cắt ngang giữa trang.
  doc.addPage()
  y = margin

  doc.setFontSize(12)
  doc.setFont(FONT_FAMILY, 'bold')
  doc.text('II. KHU VỰC TÌM KIẾM', margin, y)
  y += 7

  doc.setFontSize(9)
  doc.setFont(FONT_FAMILY, 'normal')
  const dongThongTinVungTimKiem = [
    `Phương pháp xác định: theo hai điểm (LKP - điểm đến)`,
    `Hướng bay tìm kiếm (LKP → điểm đến): ${huongBayDo.toFixed(1)}°`,
    `Mở rộng hai bên: ${props.moRongHaiBen ?? '—'} hải lý`,
    `Toạ độ LKP: ${formatToaDo(diemLkp.lat, diemLkp.lon)}`,
    `Toạ độ điểm đến: ${formatToaDo(diemDen.lat, diemDen.lon)}`,
  ]
  for (const dong of dongThongTinVungTimKiem) {
    doc.text(dong, margin, y)
    y += 5
  }
  y += 2

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { font: FONT_FAMILY, fontSize: 9, cellPadding: 1.8, halign: 'center' },
    head: [['Đỉnh', 'Vĩ độ (lat)', 'Kinh độ (lon)']],
    body: dinhDaGiac.map((diem, index) => [
      `Đỉnh ${index + 1}`,
      diem.lat.toFixed(6),
      diem.lon.toFixed(6),
    ]),
  })
  y = getFinalY(doc) + 6

  const { dataUrl, widthPx, heightPx } = veSoDoVungTimKiem({
    polygon: dinhDaGiac,
    diemLkp,
    diemDen,
    huongBayDo,
  })

  const contentWidth = pageWidth - margin * 2
  const imageHeightMm = (heightPx / widthPx) * contentWidth

  if (y + 6 + imageHeightMm > pageHeight - margin) {
    doc.addPage()
    y = margin
  }

  doc.setFont(FONT_FAMILY, 'bold')
  doc.text('Sơ đồ vùng tìm kiếm', margin, y)
  y += 4
  doc.addImage(dataUrl, 'PNG', margin, y, contentWidth, imageHeightMm)

  doc.save(`bao-cao-${slugify(suCo.tenSuCo)}.pdf`)
}

function layDinhDaGiac(khuVucFeature: Feature): ToaDo[] {
  if (khuVucFeature.geometry?.type !== 'MultiPolygon') return []

  const geometry = khuVucFeature.geometry as MultiPolygon
  const vongNgoai = geometry.coordinates[0]?.[0]
  if (!vongNgoai) return []

  // Điểm cuối trùng điểm đầu (GeoJSON polygon luôn đóng vòng) — bỏ đi khi liệt kê "đỉnh".
  return vongNgoai.slice(0, -1).map(([lon, lat]) => ({ lat, lon }))
}

// Toạ độ LKP luôn ưu tiên lấy từ chính sự cố (nguồn hiện hành, xem index.tsx) — chỉ dùng
// lại toạ độ đã lưu ở lần tính vùng tìm kiếm trước đó nếu sự cố chưa có LKP.
function layDiemLkp(
  suCo: SuCoKhanNguy,
  props: KhuVucTimKiemProperties
): ToaDo | null {
  if (suCo.lkpLat != null && suCo.lkpLon != null) {
    return { lat: suCo.lkpLat, lon: suCo.lkpLon }
  }
  if (props.toaDoLkpLat != null && props.toaDoLkpLon != null) {
    return { lat: props.toaDoLkpLat, lon: props.toaDoLkpLon }
  }
  return null
}

function formatToaDo(lat: number, lon: number) {
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`
}

function formatNgayGio(value: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleString('vi-VN')
}

function slugify(value: string) {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .toLowerCase()
  return normalized || 'su-co'
}

// jspdf-autotable gắn "lastAutoTable" vào instance jsPDF lúc runtime (không có trong kiểu
// jsPDF gốc) — bọc lại 1 chỗ duy nhất thay vì rải @ts-expect-error khắp nơi.
function getFinalY(doc: jsPDF): number {
  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
}
