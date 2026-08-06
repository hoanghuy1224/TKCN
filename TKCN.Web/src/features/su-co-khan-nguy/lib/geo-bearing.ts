export type ToaDo = { lat: number; lon: number }

// Haversine bearing — cùng công thức với GeoCalculator.ComputeBearingDegrees phía
// TKCN.Api. BE hiện chỉ trả toạ độ LKP/điểm đến trong khu_vuc_tim_kiem (không trả sẵn
// góc phương vị), nên FE tự tính lại để hiển thị "hướng bay tìm kiếm" trong báo cáo PDF.
export function computeBearingDegrees(from: ToaDo, to: ToaDo): number {
  const lat1 = degToRad(from.lat)
  const lat2 = degToRad(to.lat)
  const deltaLon = degToRad(to.lon - from.lon)

  const y = Math.sin(deltaLon) * Math.cos(lat2)
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon)

  return normalizeBearing(radToDeg(Math.atan2(y, x)))
}

function normalizeBearing(degrees: number) {
  return ((degrees % 360) + 360) % 360
}

function degToRad(degrees: number) {
  return (degrees * Math.PI) / 180
}

function radToDeg(radians: number) {
  return (radians * 180) / Math.PI
}
