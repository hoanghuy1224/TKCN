import type { ToaDo } from './geo-bearing'

type VeSoDoInput = {
  /** Các đỉnh đa giác vùng tìm kiếm — KHÔNG lặp điểm đóng vòng (điểm cuối = điểm đầu). */
  polygon: ToaDo[]
  diemLkp: ToaDo
  diemDen: ToaDo
  huongBayDo: number
}

type VeSoDoResult = {
  dataUrl: string
  widthPx: number
  heightPx: number
}

const WIDTH = 1000
const HEIGHT = 700
// Chừa lề quanh khung vẽ để đặt nhãn trục toạ độ + mũi tên hướng Bắc.
const PADDING = 70

type Point = { x: number; y: number }
type Bounds = { minLat: number; maxLat: number; minLon: number; maxLon: number }

// Vẽ sơ đồ vùng tìm kiếm bằng Canvas 2D thuần từ đúng toạ độ đã tính (KHÔNG chụp ảnh bản
// đồ Leaflet/OSM nền) — tránh hẳn rủi ro "tainted canvas" khi html2canvas gặp tile ảnh
// cross-origin không có CORS header (canvas.toDataURL() sẽ ném lỗi cho toàn bộ ảnh, không
// riêng phần tile), và không phụ thuộc mạng lúc xuất báo cáo. Cách trình bày (khung lưới
// kinh/vĩ độ + đa giác + điểm mốc) cũng giống đúng kiểu phiếu tính vùng tìm kiếm SAR trên
// giấy vẫn dùng, không phải ảnh chụp bản đồ nền.
export function veSoDoVungTimKiem(input: VeSoDoInput): VeSoDoResult {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ Canvas 2D.')
  }

  const bounds = computeBounds([...input.polygon, input.diemLkp, input.diemDen])
  const project = createProjector(bounds)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  drawGrid(ctx, bounds, project)
  drawPolygon(ctx, input.polygon.map(project))
  drawArrow(ctx, project(input.diemLkp), project(input.diemDen))
  drawMarker(ctx, project(input.diemLkp), '#2563eb', 'LKP')
  drawMarker(ctx, project(input.diemDen), '#16a34a', 'Điểm đến')
  drawNorthArrow(ctx)
  drawLegend(ctx, input.huongBayDo)

  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 1
  ctx.strokeRect(0.5, 0.5, WIDTH - 1, HEIGHT - 1)

  return { dataUrl: canvas.toDataURL('image/png'), widthPx: WIDTH, heightPx: HEIGHT }
}

function computeBounds(points: ToaDo[]): Bounds {
  const lats = points.map((p) => p.lat)
  const lons = points.map((p) => p.lon)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLon = Math.min(...lons)
  const maxLon = Math.max(...lons)

  // Nới rộng biên ~20% mỗi phía để đa giác/điểm không dính sát mép khung vẽ. Tối thiểu
  // 0.01 độ để không chia cho khoảng cách ~0 khi mọi điểm trùng nhau (dữ liệu bất thường).
  const padLat = Math.max((maxLat - minLat) * 0.2, 0.01)
  const padLon = Math.max((maxLon - minLon) * 0.2, 0.01)

  return {
    minLat: minLat - padLat,
    maxLat: maxLat + padLat,
    minLon: minLon - padLon,
    maxLon: maxLon + padLon,
  }
}

// Co kinh độ theo cos(vĩ độ trung bình) để hình chữ nhật thật ngoài đời không bị méo
// ngang trên sơ đồ, đồng thời chọn scale chung nhỏ nhất theo cả 2 chiều để giữ đúng tỉ lệ
// (không kéo giãn lệch trục nào) rồi canh giữa phần còn dư trong khung vẽ.
function createProjector(bounds: Bounds) {
  const meanLat = (bounds.minLat + bounds.maxLat) / 2
  const lonScale = Math.cos((meanLat * Math.PI) / 180)

  const drawWidth = WIDTH - PADDING * 2
  const drawHeight = HEIGHT - PADDING * 2

  const spanX = (bounds.maxLon - bounds.minLon) * lonScale
  const spanY = bounds.maxLat - bounds.minLat

  const scale = Math.min(drawWidth / spanX, drawHeight / spanY)

  const offsetX = PADDING + (drawWidth - spanX * scale) / 2
  const offsetY = PADDING + (drawHeight - spanY * scale) / 2

  return function project(point: ToaDo): Point {
    const x = offsetX + (point.lon - bounds.minLon) * lonScale * scale
    // Trục y của canvas hướng xuống, còn vĩ độ tăng dần hướng lên -> phải đảo chiều.
    const y = offsetY + (bounds.maxLat - point.lat) * scale
    return { x, y }
  }
}

// Chọn bước lưới "đẹp" (1/2/5 x luỹ thừa của 10) sao cho ra khoảng 5 vạch chia trên
// khoảng giá trị span đã cho — cùng nguyên tắc chia trục các phần mềm biểu đồ hay dùng.
function niceStep(span: number) {
  const roughStep = span / 5
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)))
  const candidates = [1, 2, 5, 10].map((m) => m * magnitude)
  return candidates.reduce((best, candidate) =>
    Math.abs(candidate - roughStep) < Math.abs(best - roughStep) ? candidate : best
  )
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  bounds: Bounds,
  project: (p: ToaDo) => Point
) {
  ctx.strokeStyle = '#e2e8f0'
  ctx.fillStyle = '#64748b'
  ctx.font = '18px sans-serif'
  ctx.lineWidth = 1

  const lonStep = niceStep(bounds.maxLon - bounds.minLon)
  const latStep = niceStep(bounds.maxLat - bounds.minLat)

  for (
    let lon = Math.ceil(bounds.minLon / lonStep) * lonStep;
    lon <= bounds.maxLon;
    lon += lonStep
  ) {
    const top = project({ lat: bounds.maxLat, lon })
    const bottom = project({ lat: bounds.minLat, lon })
    ctx.beginPath()
    ctx.moveTo(top.x, top.y)
    ctx.lineTo(bottom.x, bottom.y)
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillText(`${lon.toFixed(2)}°E`, top.x, HEIGHT - PADDING + 26)
  }

  for (
    let lat = Math.ceil(bounds.minLat / latStep) * latStep;
    lat <= bounds.maxLat;
    lat += latStep
  ) {
    const left = project({ lat, lon: bounds.minLon })
    const right = project({ lat, lon: bounds.maxLon })
    ctx.beginPath()
    ctx.moveTo(left.x, left.y)
    ctx.lineTo(right.x, right.y)
    ctx.stroke()
    ctx.textAlign = 'right'
    ctx.fillText(`${lat.toFixed(2)}°N`, PADDING - 10, left.y + 6)
  }
}

function drawPolygon(ctx: CanvasRenderingContext2D, points: Point[]) {
  if (points.length === 0) return

  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (const point of points.slice(1)) {
    ctx.lineTo(point.x, point.y)
  }
  ctx.closePath()
  ctx.fillStyle = 'rgba(220, 38, 38, 0.25)'
  ctx.fill()
  ctx.strokeStyle = '#dc2626'
  ctx.lineWidth = 2.5
  ctx.stroke()
}

// Mũi tên nét đứt LKP -> điểm đến: thể hiện trực quan hướng hành lang tìm kiếm ứng với
// "hướng bay tìm kiếm" ghi trong chú giải/phần II báo cáo.
function drawArrow(ctx: CanvasRenderingContext2D, from: Point, to: Point) {
  ctx.save()
  ctx.strokeStyle = '#1e293b'
  ctx.fillStyle = '#1e293b'
  ctx.setLineDash([6, 5])
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
  ctx.setLineDash([])

  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const headLength = 14
  ctx.beginPath()
  ctx.moveTo(to.x, to.y)
  ctx.lineTo(
    to.x - headLength * Math.cos(angle - Math.PI / 7),
    to.y - headLength * Math.sin(angle - Math.PI / 7)
  )
  ctx.lineTo(
    to.x - headLength * Math.cos(angle + Math.PI / 7),
    to.y - headLength * Math.sin(angle + Math.PI / 7)
  )
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  point: Point,
  color: string,
  label: string
) {
  ctx.beginPath()
  ctx.arc(point.x, point.y, 7, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#1e293b'
  ctx.font = 'bold 18px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(label, point.x + 12, point.y - 10)
}

// Bản đồ luôn quy chiếu kiểu vuông góc thẳng (Bắc luôn hướng lên) nên mũi tên Bắc cố định
// ở góc, không phụ thuộc dữ liệu — giống quy ước bản đồ/sơ đồ giấy.
function drawNorthArrow(ctx: CanvasRenderingContext2D) {
  const x = WIDTH - PADDING + 10
  const yTop = PADDING - 20

  ctx.save()
  ctx.strokeStyle = '#1e293b'
  ctx.fillStyle = '#1e293b'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, yTop + 30)
  ctx.lineTo(x, yTop)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x, yTop)
  ctx.lineTo(x - 6, yTop + 10)
  ctx.lineTo(x + 6, yTop + 10)
  ctx.closePath()
  ctx.fill()
  ctx.font = 'bold 16px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('B', x, yTop + 46)
  ctx.restore()
}

function drawLegend(ctx: CanvasRenderingContext2D, huongBayDo: number) {
  ctx.font = '16px sans-serif'
  ctx.fillStyle = '#1e293b'
  ctx.textAlign = 'left'
  ctx.fillText(`Hướng bay tìm kiếm: ${huongBayDo.toFixed(1)}°`, PADDING, HEIGHT - 12)
}
