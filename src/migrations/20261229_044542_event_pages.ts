import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-d1-sqlite'

/** ON DELETE is added by hand: the generator forgets it, and an old version would keep its cover from being deleted. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`events\` ADD \`cover_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`events\` ADD \`story\` text;`)
  await db.run(sql`CREATE INDEX \`events_cover_idx\` ON \`events\` (\`cover_id\`);`)
  await db.run(sql`ALTER TABLE \`_events_v\` ADD \`version_cover_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`ALTER TABLE \`_events_v\` ADD \`version_story\` text;`)
  await db.run(
    sql`CREATE INDEX \`_events_v_version_version_cover_idx\` ON \`_events_v\` (\`version_cover_id\`);`,
  )
}

/** By hand: the generated one rebuilds the tables, and on D1 that cuts events from their versions. */
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP INDEX \`_events_v_version_version_cover_idx\`;`)
  await db.run(sql`ALTER TABLE \`_events_v\` DROP COLUMN \`version_story\`;`)
  await db.run(sql`ALTER TABLE \`_events_v\` DROP COLUMN \`version_cover_id\`;`)
  await db.run(sql`DROP INDEX \`events_cover_idx\`;`)
  await db.run(sql`ALTER TABLE \`events\` DROP COLUMN \`story\`;`)
  await db.run(sql`ALTER TABLE \`events\` DROP COLUMN \`cover_id\`;`)
}
