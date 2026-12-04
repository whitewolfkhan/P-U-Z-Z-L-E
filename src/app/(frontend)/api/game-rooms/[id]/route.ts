import {
  getLocalGameRoom,
  shouldUseLocalGameRooms,
  updateLocalGameRoom,
} from '@/lib/local-game-rooms'
import { forwardToPayloadRoomRoute } from '@/lib/game-room-routes'

type RoomRouteContext = {
  params: Promise<{ id: string }>
}

// Rooms change on every move, so a production deployment must never serve a
// cached copy of this route.
export const dynamic = 'force-dynamic'

export async function GET(request: Request, { params }: RoomRouteContext) {
  const { id } = await params
  if (shouldUseLocalGameRooms()) return getLocalGameRoom(request, id)
  return forwardToPayloadRoomRoute('GET', request, ['game-rooms', id])
}

export async function PATCH(request: Request, { params }: RoomRouteContext) {
  const { id } = await params
  if (shouldUseLocalGameRooms()) return updateLocalGameRoom(request, id)
  return forwardToPayloadRoomRoute('PATCH', request, ['game-rooms', id])
}
