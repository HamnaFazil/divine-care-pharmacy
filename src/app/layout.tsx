import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Noto_Sans_Tamil } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
})

const tamil = Noto_Sans_Tamil({
  variable: '--font-tamil',
  subsets: ['tamil'],
  weight: ['400', '600', '700'],
})

export const metadata: Metadata = {
  title: 'Divine Care Pharmacy',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${tamil.variable} h-full font-sans antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
