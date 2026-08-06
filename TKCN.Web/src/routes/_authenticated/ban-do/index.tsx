import { createFileRoute } from '@tanstack/react-router'
import { BanDo } from '@/features/ban-do'

export const Route = createFileRoute('/_authenticated/ban-do/')({
  component: BanDo,
})
