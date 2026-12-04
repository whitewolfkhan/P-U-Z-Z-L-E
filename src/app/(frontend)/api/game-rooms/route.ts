import { forwardToPayloadRoomRoute } from '@/lib/game-room-routes'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return forwardToPayloadRoomRoute('GET', request, ['game-rooms'])
}

export function POST(request: Request) {
  return forwardToPayloadRoomRoute('POST', request, ['game-rooms'])
}
