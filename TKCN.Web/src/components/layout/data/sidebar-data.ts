import { LayoutDashboard, LifeBuoy, Palette, Settings, Wrench } from 'lucide-react'
import { type SidebarData } from '../types'

// Menu chính của app — chỉ gồm các trang thật sự phục vụ nghiệp vụ tìm kiếm cứu nạn
// hàng không. Các trang demo của template gốc (Auth pages, Errors, Notifications,
// Display, Help Center) vẫn còn route (không xoá) nhưng cố tình KHÔNG đưa vào menu để
// tránh gây nhiễu cho người dùng thật của hệ thống.
export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'Chung',
      items: [
        {
          title: 'Tổng quan',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: 'Sự cố khẩn nguy',
          url: '/su-co-khan-nguy',
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: 'Hệ thống',
      items: [
        {
          title: 'Cài đặt',
          icon: Settings,
          items: [
            {
              title: 'Tài khoản',
              url: '/settings/account',
              icon: Wrench,
            },
            {
              title: 'Giao diện',
              url: '/settings/appearance',
              icon: Palette,
            },
          ],
        },
      ],
    },
  ],
}
