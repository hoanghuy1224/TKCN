import { createFileRoute } from '@tanstack/react-router'
import { ApiTest } from '@/features/api-test'

export const Route = createFileRoute('/_authenticated/api-test/')({
  component: ApiTest,
})
