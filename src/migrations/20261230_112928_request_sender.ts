import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`requests\` ADD \`sender\` text;`)
  await db.run(sql`CREATE INDEX \`requests_sender_idx\` ON \`requests\` (\`sender\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`requests_sender_idx\`;`)
  await db.run(sql`ALTER TABLE \`requests\` DROP COLUMN \`sender\`;`)
}
