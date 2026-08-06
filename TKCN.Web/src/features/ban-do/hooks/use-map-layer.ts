import { useQuery } from '@tanstack/react-query'
import type { FeatureCollection } from 'geojson'
import { apiClient } from '@/lib/api-client'

async function fetchMapLayer(layerId: string) {
  const { data } = await apiClient.get<FeatureCollection>(
    `/api/map-layers/${layerId}`
  )
  return data
}

export function useMapLayerQuery(layerId: string) {
  return useQuery({
    queryKey: ['map-layer', layerId],
    queryFn: () => fetchMapLayer(layerId),
    // Dữ liệu ranh giới / hạ tầng hàng không gần như không đổi trong 1 phiên làm việc
    staleTime: Infinity,
  })
}
