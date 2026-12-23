import { Spectral, Wix_Madefor_Text } from 'next/font/google'

const display = Spectral({
  subsets: ['cyrillic', 'latin'],
  weight: ['300', '400'],
  variable: '--font-display',
})

const text = Wix_Madefor_Text({ subsets: ['cyrillic', 'latin'], variable: '--font-text' })

export const fontVariables = `${display.variable} ${text.variable}`
