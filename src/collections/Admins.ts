import type { Access, CollectionConfig } from 'payload'

const isAdmin: Access = ({ req }) => Boolean(req.user)

/**
 * The admin panel's "create first user" flow needs one unauthenticated create.
 * Once an admin exists, public creation is closed.
 */
const canCreateAdmin: Access = async ({ req }) => {
  if (req.user) return true

  const { totalDocs } = await req.payload.count({
    collection: 'admins',
    overrideAccess: true,
  })
  return totalDocs === 0
}

export const Admins: CollectionConfig = {
  slug: 'admins',
  access: {
    create: canCreateAdmin,
    delete: isAdmin,
    read: isAdmin,
    update: isAdmin,
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [],
  versions: false,
}
