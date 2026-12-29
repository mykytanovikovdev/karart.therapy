'use client'

import { createClientFeature, INSERT_BLOCK_COMMAND } from '@payloadcms/richtext-lexical/client'
import {
  $getRoot,
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
} from '@payloadcms/richtext-lexical/lexical'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { useEffect } from 'react'

function InsertAfterChosenPlugin() {
  const [editor] = useLexicalComposerContext()
  useEffect(
    () =>
      editor.registerCommand(
        INSERT_BLOCK_COMMAND,
        () => {
          const selection = $getSelection()
          const chosen = $isNodeSelection(selection) ? selection.getNodes().at(-1) : undefined
          if (chosen) {
            const place = chosen.getTopLevelElementOrThrow().getIndexWithinParent() + 1
            $getRoot().select(place, place)
          }
          // Payload inserts it itself, now after the chosen one.
          return false
        },
        COMMAND_PRIORITY_LOW,
      ),
    [editor],
  )
  return null
}

export const InsertAfterChosen = createClientFeature({
  plugins: [{ Component: InsertAfterChosenPlugin, position: 'normal' }],
})
