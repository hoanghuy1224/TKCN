import { createFileRoute } from '@tanstack/react-router'
import { SuCoKhanNguyPage } from '@/features/su-co-khan-nguy'

export const Route = createFileRoute('/_authenticated/su-co-khan-nguy/')({
  component: SuCoKhanNguyPage,
})
