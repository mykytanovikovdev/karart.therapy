import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users\` ADD \`last_sign_in\` text;`)
  await db.run(sql`ALTER TABLE \`users\` ADD \`reported_sign_ins\` text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`users\` DROP COLUMN \`last_sign_in\`;`)
  await db.run(sql`ALTER TABLE \`users\` DROP COLUMN \`reported_sign_ins\`;`)
}
