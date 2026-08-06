import { useQuery } from '@tanstack/react-query'
import { getDanhSachSuCoKhanNguy, getKhuVucTimKiem } from '../api'

export function useDanhSachSuCoKhanNguyQuery() {
  return useQuery({
    queryKey: ['su-co-khan-nguy'],
    queryFn: getDanhSachSuCoKhanNguy,
  })
}

export function useKhuVucTimKiemQuery(id: number | null) {
  return useQuery({
    queryKey: ['khu-vuc-tim-kiem', id],
    queryFn: () => getKhuVucTimKiem(id!),
    // Chỉ chưa chọn sự cố nào (id null) mới tắt query — id != null nhưng chưa tính
    // vùng tìm kiếm thì BE trả 404, đã xử lý thành null ở getKhuVucTimKiem.
    enabled: id != null,
    // 404 (chưa tính vùng tìm kiếm) là trạng thái bình thường, không phải lỗi cần retry.
    retry: false,
  })
}
