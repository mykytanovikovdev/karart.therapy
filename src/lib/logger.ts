type Entry = Record<string, unknown> & { msg?: string }

function write(level: string, sink: (line: string) => void) {
  return (entry: Entry | string, msg?: string) => {
    const fields = typeof entry === 'string' ? { msg: entry } : { ...entry, msg: msg ?? entry.msg }
    sink(JSON.stringify({ level, ...fields }))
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
