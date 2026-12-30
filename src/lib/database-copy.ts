type Row = Record<string, string | number | null>

export interface DatabaseCopy {
  createdAt: string
  tables: { name: string; sql: string; rows: Row[] }[]
  indexes: string[]
}

/**
 * Requests may hold health data and never leave Cloudflare, and the locks refer to them. A part of the
 * name, because a migration that rebuilds a table keeps the rows in one with a longer name.
 */
const COPIED_WITHOUT_ROWS = /requests|payload_locked_documents/

/** D1 takes a value of up to 2 MB. */
const PART_LENGTH = 500_000

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`

export async function copyDatabase(db: D1Database): Promise<DatabaseCopy> {
  const { results: schema } = await db
    .prepare(
      `SELECT type, name, sql FROM sqlite_master
       WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'`,
    )
    .all<{ type: string; name: string; sql: string }>()
  const tables = schema.filter(({ type }) => type === 'table')

  // One batch is one transaction, so nothing changes between two tables.
  const contents = await db.batch<Row>(
    tables.map(({ name }) =>
      db.prepare(
        `SELECT * FROM ${quote(name)}${COPIED_WITHOUT_ROWS.test(name) ? ' WHERE FALSE' : ''}`,
      ),
    ),
  )
  return {
    createdAt: new Date().toISOString(),
    tables: tables.map(({ name, sql }, index) => ({
      name,
      sql,
      rows: contents[index]?.results ?? [],
    })),
    indexes: schema.filter(({ type }) => type === 'index').map(({ sql }) => sql),
  }
}

function inParts(rows: Row[]): string[] {
  const parts: string[][] = []
  let length = Infinity
  for (const row of rows.map((value) => JSON.stringify(value))) {
    if (length + row.length > PART_LENGTH) {
      parts.push([])
      length = 0
    }
    parts.at(-1)?.push(row)
    length += row.length
  }
  return parts.map((part) => `[${part.join()}]`)
}

/** All or nothing, and only into an empty database. */
export async function restoreDatabase(db: D1Database, copy: DatabaseCopy): Promise<void> {
  const taken = await db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB '_cf_*'`)
    .first()
  if (taken) throw new Error('The database is not empty')

  await db.batch([
    // Tables refer to each other in both directions.
    db.prepare('PRAGMA defer_foreign_keys = TRUE'),
    ...copy.tables.map(({ sql }) => db.prepare(sql)),
    // Values go as JSON: a long article would not fit into the text of a statement, which D1 limits to 100 KB.
    ...copy.tables.flatMap(({ name, rows }) => {
      const columns = Object.keys(rows[0] ?? {})
      const values = columns.map((column) => `value ->> '$.${quote(column)}'`)
      const insert = `INSERT INTO ${quote(name)} (${columns.map(quote).join()})
        SELECT ${values.join()} FROM json_each(?)`
      return inParts(rows).map((part) => db.prepare(insert).bind(part))
    }),
    ...copy.indexes.map((sql) => db.prepare(sql)),
  ])
}
