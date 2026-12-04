import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Payload uploads are not used in this app, so no image domains are needed.
  // Everything else stays on Next's defaults, which Vercel supports out of the box.
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
