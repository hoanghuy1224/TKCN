import { useMemo, useState } from 'react'
import type { Feature } from 'geojson'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { GeoJSON, MapContainer, TileLayer } from 'react-leaflet'
import { MAP_LAYERS, type MapLayerConfig } from '../data/layers'
import { useMapLayerQuery } from '../hooks/use-map-layer'
import { createAirportIcon } from '../lib/airport-icon'
import { LayerTogglePanel } from './layer-toggle-panel'
import { MapLegend } from './map-legend'

// Toạ độ + zoom mặc định để khung nhìn ban đầu bao trọn lãnh thổ + vùng biển Việt Nam
const VIETNAM_CENTER: [number, number] = [16.047079, 108.20623]
const DEFAULT_ZOOM = 5

export function MapView() {
  const [visibleLayers, setVisibleLayers] = useState<Record<string, boolean>>(
    () => Object.fromEntries(MAP_LAYERS.map((layer) => [layer.id, true]))
  )

  return (
    <div className='relative min-h-0 flex-1'>
      <MapContainer
        center={VIETNAM_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className='h-full w-full'
      >
        {/* Bản đồ nền OpenStreetMap - miễn phí, không cần API key */}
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
      </MapContainer>

      <LayerTogglePanel
        layers={MAP_LAYERS}
        visibleLayers={visibleLayers}
        onToggle={(layerId, visible) =>
          setVisibleLayers((prev) => ({ ...prev, [layerId]: visible }))
        }
      />
      <MapLegend layers={MAP_LAYERS} />
    </div>
  )
}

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

// Style theo đúng yêu cầu: đường bay = nét đứt, vùng = tô mờ có viền,
// mỗi lớp 1 màu riêng (layer.color) để phân biệt trên bản đồ.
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
