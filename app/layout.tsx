import type { Metadata } from 'next'
import { JetBrains_Mono } from 'next/font/google'
import './globals.css'

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'EchoSense // RF-TACTICAL v2.4',
  description: 'Battlefield Communication Analyzer — Real-time RF spectrum analysis, threat detection & EMCON management.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${jetbrains.variable} font-mono antialiased`}
        style={{ background: '#040604', color: '#dffedd', overflow: 'hidden', width: '100%', height: '100%' }}
      >
        {children}
      </body>
    </html>
  )
}
