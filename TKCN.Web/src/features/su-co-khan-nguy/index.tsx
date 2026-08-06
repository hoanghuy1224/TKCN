import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { deleteSuCoKhanNguy } from './api'
import { SuCoFormSheet } from './components/su-co-form-sheet'
import { SuCoMap, type PickTarget, type ToaDo } from './components/su-co-map'
import { SuCoPanel } from './components/su-co-panel'
import { VeVungTimKiemDialog } from './components/ve-vung-tim-kiem-dialog'
import {
  useDanhSachSuCoKhanNguyQuery,
  useKhuVucTimKiemQuery,
} from './hooks/use-su-co-khan-nguy'
import { xuatBaoCaoSuCoPdf } from './lib/bao-cao-pdf'
import {
  khuVucFeatureToFormValues,
  veVungTimKiemDefaultValues,
  veVungTimKiemSchema,
  type VeVungTimKiemFormValues,
} from './schema'
import {
  suCoKhanNguyDefaultValues,
  suCoKhanNguySchema,
  suCoToFormValues,
  type SuCoKhanNguyFormValues,
} from './schema-su-co'

// Chỉ 1 popup hoạt động tại 1 thời điểm (Sheet thêm/sửa, Dialog xoá, panel vẽ vùng tìm
// kiếm) — tránh chồng lấp/che nhau. "ve-vung" là ngoại lệ: panel này không có overlay
// nên có thể ở cùng lúc với việc thao tác trên bản đồ (chấm điểm) mà không cần đóng.
type ActivePopup = 'create' | 'edit' | 'delete' | 've-vung' | null

// Trang "Sự cố khẩn nguy" — bản đồ CHÍNH của cả app (không còn trang /ban-do riêng):
// quản lý sự cố (xem/thêm/sửa/xoá) và vẽ vùng tìm kiếm đều thao tác ngay trên bản đồ
// này qua panel bên phải + Sheet + DraggablePanel, không tách trang riêng.
export function SuCoKhanNguyPage() {
  const queryClient = useQueryClient()
  const { data: danhSachSuCo, isLoading } = useDanhSachSuCoKhanNguyQuery()

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const { data: khuVucFeature } = useKhuVucTimKiemQuery(selectedId)

  const [infoPanelOpen, setInfoPanelOpen] = useState(true)
  const [activePopup, setActivePopup] = useState<ActivePopup>(null)
  const [pickTarget, setPickTarget] = useState<PickTarget>(null)
  // Popup ('create'/'edit') cần mở lại sau khi chấm xong LKP sự cố trên bản đồ — xem
  // handlePickLkpSuCo/handleMapPick.
  const [pickReturnPopup, setPickReturnPopup] = useState<
    'create' | 'edit' | null
  >(null)

  const selectedSuCo = danhSachSuCo?.find((s) => s.id === selectedId)

  const veVungForm = useForm<VeVungTimKiemFormValues>({
    resolver: zodResolver(veVungTimKiemSchema),
    defaultValues: veVungTimKiemDefaultValues,
  })

  // Nâng lên đây (thay vì tạo trong SuCoKhanNguyForm) để giá trị đã nhập không mất khi
  // Sheet phải đóng tạm thời lúc chấm điểm LKP trên bản đồ — xem handlePickLkpSuCo.
  const suCoForm = useForm<SuCoKhanNguyFormValues>({
    resolver: zodResolver(suCoKhanNguySchema),
    defaultValues: suCoKhanNguyDefaultValues,
  })
  const suCoFormLkpLat = suCoForm.watch('lkpLat')
  const suCoFormLkpLon = suCoForm.watch('lkpLon')

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSuCoKhanNguy(id),
    onSuccess: () => {
      toast.success('Đã xoá sự cố.')
      queryClient.invalidateQueries({ queryKey: ['su-co-khan-nguy'] })
      setSelectedId(null)
      setActivePopup(null)
    },
  })

  // Chuyển popup: huỷ luôn thao tác chấm điểm dở dang (nếu có) — tránh còn sót banner
  // "nhấp vào bản đồ để chọn..." trong khi popup đang mở lại là 1 form không liên quan.
  function openPopup(popup: ActivePopup) {
    setPickTarget(null)
    setActivePopup(popup)
  }

  function handleOpenCreate() {
    suCoForm.reset(suCoKhanNguyDefaultValues)
    openPopup('create')
  }

  function handleOpenEdit() {
    if (!selectedSuCo) return
    suCoForm.reset(suCoToFormValues(selectedSuCo))
    openPopup('edit')
  }

  // Chỉ có 1 toạ độ LKP cho mỗi sự cố — nếu đã nhập ở form sự cố thì đó luôn là
  // nguồn duy nhất cho form vẽ vùng (không hỏi lại/không cho chấm lại trên bản đồ).
  // Chỉ khi sự cố CHƯA có LKP thì mới cần chấm điểm LKP trực tiếp trên bản đồ.
  const lkpTuSuCo: ToaDo | undefined =
    selectedSuCo?.lkpLat != null && selectedSuCo?.lkpLon != null
      ? { lat: selectedSuCo.lkpLat, lon: selectedSuCo.lkpLon }
      : undefined

  // Nếu sự cố đang chọn ĐÃ có vùng tìm kiếm, điền lại điểm đến + mở rộng y hệt tham
  // số lần tính trước (đọc từ properties của khuVucFeature) thay vì để trống — trả
  // lời "muốn vẽ lại vùng cũ thì làm sao": mở lên là thấy ngay, chỉnh gì thì chỉnh
  // rồi tính lại. Riêng LKP luôn ưu tiên lấy từ sự cố (nguồn hiện hành), chỉ dùng
  // lại LKP đã lưu trong lần tính trước nếu sự cố chưa có LKP.
  function handleOpenVeVungTimKiem() {
    const tuLanTinhTruoc = khuVucFeatureToFormValues(khuVucFeature)
    veVungForm.reset({
      ...tuLanTinhTruoc,
      diemLkp: lkpTuSuCo ?? tuLanTinhTruoc.diemLkp,
    })
    openPopup('ve-vung')
  }

  // Panel "Vẽ vùng tìm kiếm" là DraggablePanel (không phải modal) nên không cần đóng nó
  // lại mới click được bản đồ — chỉ cần bật/tắt pickTarget, panel vẫn hiện nguyên đó,
  // người dùng tự kéo nó ra chỗ khác nếu nó đang che điểm cần chấm.
  function handlePickOnMap(target: PickTarget) {
    setPickTarget(target)
  }

  // Form Thêm/Sửa sự cố là Sheet (modal, có overlay che bản đồ) — khác panel "vẽ vùng
  // tìm kiếm". Phải ĐÓNG Sheet tạm thời mới click được bản đồ, rồi mở lại đúng popup sau
  // khi chấm xong (pickReturnPopup nhớ popup nào cần mở lại). Dữ liệu form không mất vì
  // suCoForm sống ở component cha, không tạo lại mỗi lần Sheet mount.
  function handlePickLkpSuCo() {
    if (activePopup !== 'create' && activePopup !== 'edit') return
    setPickReturnPopup(activePopup)
    setActivePopup(null)
    setPickTarget('lkpSuCo')
  }

  function handleMapPick(toaDo: ToaDo) {
    if (!pickTarget) return
    if (pickTarget === 'lkpSuCo') {
      suCoForm.setValue('lkpLat', toaDo.lat, { shouldValidate: true })
      suCoForm.setValue('lkpLon', toaDo.lon, { shouldValidate: true })
      setActivePopup(pickReturnPopup)
      setPickReturnPopup(null)
    } else {
      veVungForm.setValue(pickTarget, toaDo, { shouldValidate: true })
    }
    setPickTarget(null)
  }

  function handleCancelPick() {
    if (pickTarget === 'lkpSuCo') {
      setActivePopup(pickReturnPopup)
      setPickReturnPopup(null)
    }
    setPickTarget(null)
  }

  // Chỉ bấm được khi đã có khuVucFeature (nút bên SuCoPanel tự disable lúc chưa có) nên
  // selectedSuCo/khuVucFeature luôn tồn tại ở đây trên thực tế; vẫn kiểm tra lại cho chắc
  // (vd race lúc vừa đổi sự cố khác) và báo lỗi rõ ràng thay vì crash im lặng.
  //
  // xuatBaoCaoSuCoPdf là async (tải font tiếng Việt ~2.7MB bằng dynamic import() ngay lúc
  // xuất, không tải sẵn lúc vào trang) nên hiện toast "Đang tạo..." — vài trăm ms tới vài
  // giây tuỳ mạng, không nên im lặng để người dùng khỏi tưởng bấm không ăn.
  function handleExportPdf() {
    if (!selectedSuCo || !khuVucFeature) return
    toast.promise(xuatBaoCaoSuCoPdf(selectedSuCo, khuVucFeature), {
      loading: 'Đang tạo báo cáo PDF...',
      success: 'Đã xuất báo cáo PDF.',
      error: (error) =>
        error instanceof Error ? error.message : 'Không thể xuất báo cáo PDF.',
    })
  }

  return (
    <>
      <Header>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      {/* flex row thật (không phải panel nổi tuyệt đối): bản đồ + SuCoPanel là 2 cột
          layout thật sự, panel chiếm không gian riêng bên phải (border-s), không đè
          lên bản đồ — giống bố cục sidebar trái (menu chính, có sẵn) + nội dung. */}
      <Main fixed fluid className='p-0'>
        <div className='flex min-h-0 flex-1'>
          <div className='relative min-h-0 flex-1'>
            <SuCoMap
              danhSachSuCo={danhSachSuCo ?? []}
              selectedId={selectedId}
              onSelect={setSelectedId}
              khuVucFeature={khuVucFeature}
              pickTarget={pickTarget}
              onPick={handleMapPick}
              onCancelPick={handleCancelPick}
              diemLkp={veVungForm.watch('diemLkp')}
              diemDen={veVungForm.watch('diemDen')}
              lkpFormSuCo={
                (activePopup === 'create' ||
                  activePopup === 'edit' ||
                  pickTarget === 'lkpSuCo') &&
                suCoFormLkpLat != null &&
                suCoFormLkpLon != null
                  ? { lat: suCoFormLkpLat, lon: suCoFormLkpLon }
                  : undefined
              }
            />
          </div>

          <SuCoPanel
            open={infoPanelOpen}
            onOpenChange={setInfoPanelOpen}
            danhSachSuCo={danhSachSuCo}
            isLoading={isLoading}
            selectedSuCo={selectedSuCo}
            khuVucFeature={khuVucFeature}
            onSelect={setSelectedId}
            onBackToList={() => setSelectedId(null)}
            onOpenCreate={handleOpenCreate}
            onOpenEdit={handleOpenEdit}
            onOpenDelete={() => openPopup('delete')}
            onOpenVeVungTimKiem={handleOpenVeVungTimKiem}
            onExportPdf={handleExportPdf}
          />
        </div>
      </Main>

      <SuCoFormSheet
        mode='create'
        form={suCoForm}
        onPickOnMap={handlePickLkpSuCo}
        open={activePopup === 'create'}
        onOpenChange={(open) => setActivePopup(open ? 'create' : null)}
        onSuccess={(suCo) => {
          setActivePopup(null)
          setSelectedId(suCo.id)
        }}
      />

      {selectedSuCo && (
        <SuCoFormSheet
          mode='edit'
          suCoId={selectedSuCo.id}
          form={suCoForm}
          onPickOnMap={handlePickLkpSuCo}
          open={activePopup === 'edit'}
          onOpenChange={(open) => setActivePopup(open ? 'edit' : null)}
          onSuccess={() => setActivePopup(null)}
        />
      )}

      {selectedSuCo && (
        <VeVungTimKiemDialog
          suCoId={selectedSuCo.id}
          open={activePopup === 've-vung'}
          onOpenChange={(open) => setActivePopup(open ? 've-vung' : null)}
          form={veVungForm}
          onPickOnMap={handlePickOnMap}
          lkpLocked={lkpTuSuCo != null}
        />
      )}

      <ConfirmDialog
        open={activePopup === 'delete'}
        onOpenChange={(open) => setActivePopup(open ? 'delete' : null)}
        title='Xoá sự cố'
        desc={`Bạn có chắc muốn xoá sự cố "${selectedSuCo?.tenSuCo}"? Vùng tìm kiếm đã tính (nếu có) cũng sẽ bị xoá theo. Hành động này không thể hoàn tác.`}
        confirmText='Xoá'
        destructive
        isLoading={deleteMutation.isPending}
        handleConfirm={() =>
          selectedId != null && deleteMutation.mutate(selectedId)
        }
      />
    </>
  )
}
