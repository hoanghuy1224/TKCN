import { useEffect, useMemo, useRef, useState } from 'react'
import type { Feature } from 'geojson'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  GeoJSON,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet'
import { Button } from '@/components/ui/button'
import { LayerTogglePanel } from '@/features/ban-do/components/layer-toggle-panel'
import { MapLegend } from '@/features/ban-do/components/map-legend'
import { MAP_LAYERS, type MapLayerConfig } from '@/features/ban-do/data/layers'
import { useMapLayerQuery } from '@/features/ban-do/hooks/use-map-layer'
import { createAirportIcon } from '@/features/ban-do/lib/airport-icon'
import type { SuCoKhanNguy } from '../api'
import { createPinIcon } from '../lib/pin-icon'

const VIETNAM_CENTER: [number, number] = [16.047079, 108.20623]
const DEFAULT_ZOOM = 6
const SELECTED_ZOOM = 9

export type ToaDo = { lat: number; lon: number }
// 'lkpSuCo': chấm điểm LKP cho form Thêm/Sửa sự cố (khác 'diemLkp' của form "vẽ vùng
// tìm kiếm" — 2 form độc lập, xem index.tsx phần handleMapPick).
export type PickTarget = 'diemLkp' | 'diemDen' | 'lkpSuCo' | null

const SU_CO_ICON = createPinIcon('#f59e0b')
const SU_CO_SELECTED_ICON = createPinIcon('#dc2626')
const LKP_CHON_ICON = createPinIcon('#2563eb')
const DIEM_DEN_ICON = createPinIcon('#16a34a')

type SuCoMapProps = {
  danhSachSuCo: SuCoKhanNguy[]
  selectedId: number | null
  onSelect: (id: number) => void
  khuVucFeature: Feature | null | undefined
  pickTarget: PickTarget
  onPick: (toaDo: ToaDo) => void
  onCancelPick: () => void
  diemLkp?: ToaDo
  diemDen?: ToaDo
  // Toạ độ LKP đang nhập ở form Thêm/Sửa sự cố (Sheet) — hiện marker xem trước ngay cả
  // khi chỉ mới gõ tay, không đợi bấm "Chọn trên bản đồ".
  lkpFormSuCo?: ToaDo
}

// Bản đồ CHÍNH của cả app (thay cho trang /ban-do riêng — không còn menu "Bản đồ" nữa):
// hiện đủ các lớp GIS nền (sân bay/đường bay/vùng biển/FIR/lãnh thổ, tái dùng nguyên
// hook/data/component đã tách sẵn ở features/ban-do, KHÔNG đụng vào MapView.tsx gốc)
// CỘNG với marker tất cả sự cố khẩn nguy vẽ đè lên trên. Click marker sự cố để chọn
// (xem/sửa/xoá/vẽ vùng tìm kiếm ở panel bên cạnh, xem su-co-panel.tsx) — "vẽ vùng tìm
// kiếm" (kể cả chấm điểm click-to-pick) cũng thao tác ngay trên bản đồ này.
export function SuCoMap({
  danhSachSuCo,
  selectedId,
  onSelect,
  khuVucFeature,
  pickTarget,
  onPick,
  onCancelPick,
  diemLkp,
  diemDen,
  lkpFormSuCo,
}: SuCoMapProps) {
  const mapRef = useRef<L.Map | null>(null)

  const [visibleLayers, setVisibleLayers] = useState<Record<string, boolean>>(
    () => Object.fromEntries(MAP_LAYERS.map((layer) => [layer.id, true]))
  )

  const initialCenter: [number, number] = useMemo(() => {
    const withLkp = danhSachSuCo.find(
      (s) => s.lkpLat != null && s.lkpLon != null
    )
    return withLkp ? [withLkp.lkpLat!, withLkp.lkpLon!] : VIETNAM_CENTER
  }, [danhSachSuCo])

  const selectedSuCo = danhSachSuCo.find((s) => s.id === selectedId)

  // Chuyển toạ độ pixel click (trong div overlay) sang lat/lon thật của bản đồ — dùng
  // API containerPointToLatLng có sẵn của Leaflet, không phụ thuộc vào cơ chế sự kiện
  // 'click' riêng của Leaflet (xem giải thích ở PickOverlay bên dưới).
  function handleOverlayClick(e: React.MouseEvent<HTMLDivElement>) {
    const map = mapRef.current
    if (!map) return
    const rect = e.currentTarget.getBoundingClientRect()
    const point = L.point(e.clientX - rect.left, e.clientY - rect.top)
    const latlng = map.containerPointToLatLng(point)
    onPick({ lat: latlng.lat, lon: latlng.lng })
  }

  return (
    // z-0: Leaflet tự set z-index cho các pane nội bộ (tile/marker/tooltip/control...)
    // từ 200 tới 1000 — nếu không "nhốt" chúng trong 1 stacking context riêng (z-0 +
    // position: relative) thì các pane này sẽ đè lên MỌI Dialog/Sheet khác của trang
    // (shadcn Dialog/Sheet chỉ z-50), khiến bản đồ luôn hiện trên cùng dù có modal mở.
    <div className='relative z-0 h-full w-full'>
      <MapContainer
        ref={mapRef}
        center={initialCenter}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className='h-full w-full'
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        />

        {MAP_LAYERS.map(
          (layer) =>
            visibleLayers[layer.id] && (
              <MapLayerGeoJson key={layer.id} layer={layer} />
            )
        )}

        <InvalidateSizeOnResize />

        {selectedSuCo?.lkpLat != null && selectedSuCo.lkpLon != null && (
          <FlyToSelected
            position={[selectedSuCo.lkpLat, selectedSuCo.lkpLon]}
          />
        )}

        {danhSachSuCo.map(
          (suCo) =>
            suCo.lkpLat != null &&
            suCo.lkpLon != null && (
              <Marker
                key={suCo.id}
                position={[suCo.lkpLat, suCo.lkpLon]}
                icon={suCo.id === selectedId ? SU_CO_SELECTED_ICON : SU_CO_ICON}
                eventHandlers={{ click: () => onSelect(suCo.id) }}
              >
                <Tooltip permanent={suCo.id === selectedId} direction='top'>
                  {suCo.tenSuCo}
                </Tooltip>
              </Marker>
            )
        )}

        {diemLkp && (
          <Marker position={[diemLkp.lat, diemLkp.lon]} icon={LKP_CHON_ICON}>
            <Tooltip permanent direction='top'>
              LKP (đã chọn)
            </Tooltip>
          </Marker>
        )}

        {diemDen && (
          <Marker position={[diemDen.lat, diemDen.lon]} icon={DIEM_DEN_ICON}>
            <Tooltip permanent direction='top'>
              Điểm đến (đã chọn)
            </Tooltip>
          </Marker>
        )}

        {lkpFormSuCo && (
          <Marker
            position={[lkpFormSuCo.lat, lkpFormSuCo.lon]}
            icon={LKP_CHON_ICON}
          >
            <Tooltip permanent direction='top'>
              LKP (đang nhập)
            </Tooltip>
          </Marker>
        )}

        {khuVucFeature && (
          <GeoJSON
            key={JSON.stringify(khuVucFeature.geometry)}
            data={khuVucFeature}
            style={{
              color: '#dc2626',
              weight: 2,
              fillColor: '#dc2626',
              fillOpacity: 0.2,
            }}
          />
        )}
      </MapContainer>

      <LayerTogglePanel
        layers={MAP_LAYERS}
        visibleLayers={visibleLayers}
        onToggle={(layerId, visible) =>
          setVisibleLayers((prev) => ({ ...prev, [layerId]: visible }))
        }
      />
      <MapLegend layers={MAP_LAYERS} />

      {/* Lớp phủ chấm điểm — KHÔNG dùng useMapEvents/sự kiện 'click' nội bộ của Leaflet
          nữa (Leaflet tự phân biệt click/kéo bằng ngưỡng pixel riêng, thực tế cho thấy
          hay bị nuốt mất sự kiện dù đã nới clickTolerance). Thay bằng 1 div phủ kín bản
          đồ với onClick THUẦN của React — cơ chế click chuẩn, đáng tin cậy, đã kiểm
          chứng qua việc click chọn marker vẫn luôn hoạt động — rồi tự quy đổi toạ độ
          pixel sang lat/lon bằng map.containerPointToLatLng(). Chỉ render khi đang chấm
          điểm (pickTarget khác null) nên không ảnh hưởng thao tác kéo/zoom bản đồ bình
          thường lúc không chấm điểm. */}
      {pickTarget && (
        <div
          className='absolute inset-0 z-[900] cursor-crosshair'
          onClick={handleOverlayClick}
        />
      )}

      {pickTarget && (
        <div className='absolute top-4 left-1/2 z-[1000] flex -translate-x-1/2 items-center gap-3 rounded-md bg-background px-4 py-2 shadow-lg'>
          <span className='text-sm'>
            Nhấp vào bản đồ để chọn{' '}
            {pickTarget === 'diemLkp'
              ? 'điểm LKP'
              : pickTarget === 'diemDen'
                ? 'điểm đến'
                : 'toạ độ LKP sự cố'}
            .
          </span>
          <Button size='sm' variant='outline' onClick={onCancelPick}>
            Huỷ
          </Button>
        </div>
      )}
    </div>
  )
}

// Sao lại nguyên logic render 1 lớp GIS từ features/ban-do/components/map-view.tsx
// (không import trực tiếp vì đó là page component tự tạo MapContainer riêng, không tách
// sẵn thành component con dùng lại được — và theo yêu cầu KHÔNG sửa file đó).
function MapLayerGeoJson({ layer }: { layer: MapLayerConfig }) {
  const { data } = useMapLayerQuery(layer.id)
  const airportIcon = useMemo(
    () => createAirportIcon(layer.color),
    [layer.color]
  )

  if (!data) return null

  return (
    <GeoJSON
      data={data}
      style={geometryStyle(layer)}
      pointToLayer={(_feature, latlng) =>
        L.marker(latlng, { icon: airportIcon })
      }
      onEachFeature={(feature, leafletLayer) => {
        const label = getFeatureLabel(feature, layer)
        if (label) {
          leafletLayer.bindPopup(`<strong>${layer.label}</strong><br/>${label}`)
        }
      }}
    />
  )
}

function geometryStyle(layer: MapLayerConfig): L.PathOptions {
  if (layer.kind === 'line') {
    return { color: layer.color, weight: 2.5, dashArray: '6 6' }
  }
  if (layer.kind === 'polygon') {
    return {
      color: layer.color,
      weight: 1.5,
      fillColor: layer.color,
      fillOpacity: 0.2,
    }
  }
  return {}
}

function getFeatureLabel(feature: Feature, layer: MapLayerConfig) {
  const value = feature.properties?.[layer.labelField]
  return typeof value === 'string' && value.trim().length > 0 ? value : null
}

// Lượn bản đồ tới sự cố vừa được chọn (từ panel hoặc click marker) để người dùng luôn
// thấy rõ sự cố đang thao tác, không phải tự kéo bản đồ đi tìm.
function FlyToSelected({ position }: { position: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.flyTo(position, Math.max(map.getZoom(), SELECTED_ZOOM))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position[0], position[1]])

  return null
}

// Panel bên phải là 1 sidebar thật (chiếm không gian layout, không phải card nổi đè
// lên bản đồ) — nên khung chứa MapContainer đổi kích thước thật mỗi lần đóng/mở panel.
// Leaflet không tự phát hiện việc này, phải chủ động gọi invalidateSize() khi container
// đổi kích thước, nếu không bản đồ sẽ hiện xám ở phần vừa lộ ra.
function InvalidateSizeOnResize() {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(container)
    return () => observer.disconnect()
  }, [map])

  return null
}
