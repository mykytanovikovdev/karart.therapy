type Entry = Error | (Record<string, unknown> & { msg?: string })

/**
 * Drizzle puts the values of a failed query into the properties, the message and the stack of the
 * error, and Payload also logs the message alone. For a request of a visitor these are private data,
 * and logs outlive the request.
 */
function withoutValues(_key: string, value: unknown): unknown {
  if (typeof value === 'string') return value.split('\nparams: ')[0]
  if (!(value instanceof Error)) return value
  const { name, message, stack, cause } = value
  return { name, message, stack: stack?.replace(message, ''), cause }
}

function write(level: string, sink: (line: string) => void) {
  return (entry: Entry | string, msg?: string) => {
    const fields =
      typeof entry === 'string'
        ? { msg: entry }
        : entry instanceof Error
          ? { err: entry, msg }
          : { ...entry, msg: msg ?? entry.msg }
    sink(JSON.stringify({ level, ...fields }, withoutValues))
  }
}

/**
 * One JSON object per line, which Workers Logs can index and filter.
 * Payload's default logger (pino) needs worker threads and does not run on Workers.
 */
export const workersLogger = {
  level: process.env.PAYLOAD_LOG_LEVEL ?? 'info',
  trace: write('trace', console.debug),
  debug: write('debug', console.debug),
  info: write('info', console.log),
  warn: write('warn', console.warn),
  error: write('error', console.error),
  fatal: write('fatal', console.error),
  silent: () => undefined,
}
