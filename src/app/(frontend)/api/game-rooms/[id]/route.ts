import { forwardToPayloadRoomRoute } from '@/lib/game-room-routes'

type RoomRouteContext = {
  params: Promise<{ id: string }>
}

// Rooms change on every move, so a production deployment must never serve a
// cached copy of this route.
export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: RoomRouteContext) {
  const { id } = await params
  return forwardToPayloadRoomRoute('GET', request, ['game-rooms', id])
}
