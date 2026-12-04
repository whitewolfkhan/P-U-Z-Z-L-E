import type { Metadata, Viewport } from 'next'
import './styles.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Puzzly — Collaborative Jigsaw Puzzles',
  description:
    'Relax with 26 solo jigsaw levels, or invite friends and solve one shared picture together in real time.',
  icons: {
    icon: '/favicon.svg',
  },
}

export const viewport: Viewport = {
  themeColor: '#fffaf2',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-zinc-950 antialiased">{children}</body>
    </html>
  )
}
