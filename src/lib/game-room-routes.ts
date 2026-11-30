import { REST_GET, REST_PATCH, REST_POST } from '@payloadcms/next/routes'

export async function forwardToPayloadRoomRoute(
  method: 'GET' | 'POST' | 'PATCH',
  request: Request,
  slug: string[],
) {
  const { default: config } = await import('@/payload.config')
  const builder = method === 'GET' ? REST_GET : method === 'POST' ? REST_POST : REST_PATCH
  return builder(config)(request, { params: Promise.resolve({ slug }) })
}
