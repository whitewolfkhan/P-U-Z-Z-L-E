import { REST_DELETE, REST_GET, REST_PATCH, REST_POST } from '@payloadcms/next/routes'

/**
 * Runs Payload's own REST handler in-process so collection access rules stay in
 * force. A missing or unhealthy Payload deployment must answer with JSON, not a
 * generic HTML 500, because the game client renders the error message.
 */
export async function forwardToPayloadRoomRoute(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  request: Request,
  slug: string[],
) {
  try {
    const { default: config } = await import('@/payload.config')
    const builder =
      method === 'GET'
        ? REST_GET
        : method === 'POST'
          ? REST_POST
          : method === 'PATCH'
            ? REST_PATCH
            : REST_DELETE
    return await builder(config)(request, { params: Promise.resolve({ slug }) })
  } catch (error) {
    console.error('[game-rooms] Payload request failed', error)
    return Response.json(
      {
        errors: [
          {
            message:
              'The multiplayer server is not available right now. Please try again in a moment.',
          },
        ],
      },
      { status: 503 },
    )
  }
}
