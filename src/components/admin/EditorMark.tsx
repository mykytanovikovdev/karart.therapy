'use client'

import { useEffect } from 'react'

import { rememberEditor } from '@/lib/admin/editor-mark'

/** From now on the site shows this browser the button «Править», see docs/preview.md. */
export function EditorMark() {
  useEffect(rememberEditor, [])
  return null
}
