
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AuthProvider } from './contexts/AuthContext'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  display: 'swap',
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'LogixFlow | Gestão de Frotas',
    template: '%s | LogixFlow',
  },
  description:
    'LogixFlow — Plataforma demonstrativa de gestão de frotas, viagens, motoristas, manutenções e abastecimentos. Desenvolvida pela AW TECHNOLOGY.',
  applicationName: 'LogixFlow',
  authors: [{ name: 'AW TECHNOLOGY' }],
  creator: 'AW TECHNOLOGY',
  keywords: [
    'LogixFlow',
    'gestão de frotas',
    'controle de veículos',
    'gestão de viagens',
    'AW TECHNOLOGY',
  ],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b1120',
  colorScheme: 'dark',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
