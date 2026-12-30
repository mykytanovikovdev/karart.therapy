const KB = 1024
const MB = 1024 * KB

/** Largest file an editor can upload. Phone photos are usually 3 to 12 MB. */
export const MAX_FILE_SIZE = 20 * MB

/** Largest request body from someone who is not signed in. */
export const MAX_ANONYMOUS_BODY = 32 * KB

/** For the whole site: the limit for one address does not stop many of them. Real ones are a few a day. */
export const MAX_REQUESTS_A_DAY = 200

/** People in one office or mobile network share an address, so it is more than one person needs. */
export const MAX_REQUESTS_A_DAY_FROM_ONE = 10

/** Somebody may enter the address of another person. Counted by requests. */
export const MAX_LETTERS_A_DAY_TO_ONE = 3

/** For the whole site: one mailbox can have many spellings, and complaints harm the domain. */
export const MAX_LETTERS_A_DAY = 30

/** Messages in Telegram about single requests. More of them arrive as one summary. */
export const MAX_NOTIFICATIONS_AN_HOUR = 20

/** Largest request body from a signed-in editor: one file plus its form fields. */
export const MAX_EDITOR_BODY = MAX_FILE_SIZE + MB
