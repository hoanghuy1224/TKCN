export type MapLayerKind = 'point' | 'line' | 'polygon'

export type MapLayerConfig = {
  /** Phải khớp chính xác 1 trong 5 tên lớp mà TKCN.Api whitelist ở GET /api/map-layers/{layerName} */
  id: string
  label: string
  kind: MapLayerKind
  color: string
  /** Tên thuộc tính GeoJSON dùng làm nhãn khi bấm vào 1 feature trên bản đồ */
  labelField: string
}

// Thứ tự trong mảng quyết định thứ tự vẽ trên bản đồ (phần tử sau vẽ đè lên phần tử trước):
// vùng (polygon) -> đường bay (line) -> sân bay (point), để điểm/đường luôn nổi trên vùng tô mờ.
export const MAP_LAYERS: MapLayerConfig[] = [
  {
    id: 'LanhthoVN',
    label: 'Lãnh thổ Việt Nam',
    kind: 'polygon',
    color: '#16a34a',
    labelField: 'Ten',
  },
  {
    id: 'vungBien',
    label: 'Vùng biển',
    kind: 'polygon',
    color: '#0ea5e9',
    labelField: 'Ten',
  },
  {
    id: 'vungThongBaoBay',
    label: 'Vùng thông báo bay (FIR)',
    kind: 'polygon',
    color: '#f59e0b',
    labelField: 'Ten',
  },
  {
    id: 'hethongDuongBay',
    label: 'Đường bay',
    kind: 'line',
    color: '#2563eb',
    labelField: 'TenDuongBay',
  },
  {
    id: 'heThongSanBay',
    label: 'Sân bay',
    kind: 'point',
    color: '#dc2626',
    labelField: 'TenTa',
  },
]
