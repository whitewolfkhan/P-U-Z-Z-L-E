import {
  createLocalGameRoom,
  listLocalGameRooms,
  shouldUseLocalGameRooms,
} from '@/lib/local-game-rooms'
import { forwardToPayloadRoomRoute } from '@/lib/game-room-routes'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  if (shouldUseLocalGameRooms()) return listLocalGameRooms(request)
  return forwardToPayloadRoomRoute('GET', request, ['game-rooms'])
}

export function POST(request: Request) {
  if (shouldUseLocalGameRooms()) return createLocalGameRoom(request)
  return forwardToPayloadRoomRoute('POST', request, ['game-rooms'])
}
