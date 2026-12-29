const KEY = 'editor'

/** Storage may be closed by the settings of the browser. The site only loses a shortcut then. */
function withStorage<T>(action: (storage: Storage) => T): T | undefined {
  try {
    return action(localStorage)
  } catch {
    return undefined
  }
}

export function rememberEditor(): void {
  withStorage((storage) => {
    storage.setItem(KEY, 'yes')
  })
}

export function forgetEditor(): void {
  withStorage((storage) => {
    storage.removeItem(KEY)
  })
}

export const isEditorHere = (): boolean =>
  withStorage((storage) => storage.getItem(KEY) !== null) ?? false
