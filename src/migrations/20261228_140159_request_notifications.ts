import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`requests\` ADD \`notified_at\` text;`)
  await db.run(sql`ALTER TABLE \`requests\` ADD \`reminded_at\` text;`)
  await db.run(sql`CREATE INDEX \`requests_notified_at_idx\` ON \`requests\` (\`notified_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`requests_notified_at_idx\`;`)
  await db.run(sql`ALTER TABLE \`requests\` DROP COLUMN \`notified_at\`;`)
  await db.run(sql`ALTER TABLE \`requests\` DROP COLUMN \`reminded_at\`;`)
}
