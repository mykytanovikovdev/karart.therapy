import { Alice, Manrope } from 'next/font/google'

const display = Alice({
  subsets: ['cyrillic', 'latin'],
  weight: '400',
  variable: '--font-display',
})

const text = Manrope({ subsets: ['cyrillic', 'latin'], variable: '--font-text' })

export const fontVariables = `${display.variable} ${text.variable}`
