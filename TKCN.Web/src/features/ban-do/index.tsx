import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { MapView } from './components/map-view'

export function BanDo() {
  return (
    <>
      <Header>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      {/* fixed: Main chiếm hết chiều cao còn lại theo layout admin (không cuộn trang).
          fluid + p-0: bỏ max-width và padding mặc định vì bản đồ cần full-bleed. */}
      <Main fixed fluid className='p-0'>
        <MapView />
      </Main>
    </>
  )
}
