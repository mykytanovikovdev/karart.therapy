const KB = 1024
const MB = 1024 * KB

/** Largest file an editor can upload. Phone photos are usually 3 to 12 MB. */
export const MAX_FILE_SIZE = 20 * MB

/** Largest request body from someone who is not signed in: sign-in and the contact form. */
export const MAX_ANONYMOUS_BODY = 32 * KB

/** Largest request body from a signed-in editor: one file plus its form fields. */
export const MAX_EDITOR_BODY = MAX_FILE_SIZE + MB

export const MIN_PASSWORD_LENGTH = 14
