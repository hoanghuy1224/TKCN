import axios from 'axios'
import { useAuthStore } from '@/stores/auth-store'

// Client axios dùng chung cho toàn bộ app khi gọi TKCN.Api.
// baseURL đọc từ .env (VITE_API_BASE_URL) để dễ đổi giữa các môi trường
// (dev local, staging, production) mà không phải sửa code.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})

// Tự động gắn access token (nếu có) vào mọi request, bao gồm cả các request
// gọi /api/auth/login sẽ chưa có token nên header đơn giản là không được thêm.
apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState().auth
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})
