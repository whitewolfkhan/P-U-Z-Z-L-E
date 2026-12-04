import { runRoomAction } from '@/lib/game-room-service'

type RoomActionContext = {
  params: Promise<{ id: string }>
}

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: RoomActionContext) {
  const { id } = await params
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return Response.json({ errors: [{ message: 'The room action is invalid.' }] }, { status: 400 })
  }

  return runRoomAction(request, id, body)
}
