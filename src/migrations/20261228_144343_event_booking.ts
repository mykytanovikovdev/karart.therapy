import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

// The generated copy also read `purpose` from the old table, which does not have it, and SQLite takes an
// unknown name in double quotes for a text. Now the default fills it.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_requests\` (
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`status\` text DEFAULT 'new' NOT NULL,
  	\`name\` text NOT NULL,
  	\`purpose\` text DEFAULT 'Знакомство' NOT NULL,
  	\`contact_method\` text NOT NULL,
  	\`contact\` text NOT NULL,
  	\`preferred_time\` text,
  	\`message\` text,
  	\`age\` numeric,
  	\`gender\` text,
  	\`consent\` integer DEFAULT false NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`notified_at\` text,
  	\`reminded_at\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`INSERT INTO \`__new_requests\`("id", "status", "name", "contact_method", "contact", "preferred_time", "message", "age", "gender", "consent", "created_at", "notified_at", "reminded_at", "updated_at") SELECT "id", "status", "name", "contact_method", "contact", "preferred_time", "message", "age", "gender", "consent", "created_at", "notified_at", "reminded_at", "updated_at" FROM \`requests\`;`)
  await db.run(sql`DROP TABLE \`requests\`;`)
  await db.run(sql`ALTER TABLE \`__new_requests\` RENAME TO \`requests\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`requests_created_at_idx\` ON \`requests\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`requests_notified_at_idx\` ON \`requests\` (\`notified_at\`);`)
  await db.run(sql`CREATE INDEX \`requests_updated_at_idx\` ON \`requests\` (\`updated_at\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_requests\` (
  	\`id\` text PRIMARY KEY NOT NULL,
  	\`status\` text DEFAULT 'new' NOT NULL,
  	\`name\` text NOT NULL,
  	\`contact_method\` text NOT NULL,
  	\`contact\` text NOT NULL,
  	\`preferred_time\` text NOT NULL,
  	\`message\` text,
  	\`age\` numeric,
  	\`gender\` text,
  	\`consent\` integer DEFAULT false NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`notified_at\` text,
  	\`reminded_at\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
  );
  `)
  await db.run(sql`INSERT INTO \`__new_requests\`("id", "status", "name", "contact_method", "contact", "preferred_time", "message", "age", "gender", "consent", "created_at", "notified_at", "reminded_at", "updated_at") SELECT "id", "status", "name", "contact_method", "contact", "preferred_time", "message", "age", "gender", "consent", "created_at", "notified_at", "reminded_at", "updated_at" FROM \`requests\`;`)
  await db.run(sql`DROP TABLE \`requests\`;`)
  await db.run(sql`ALTER TABLE \`__new_requests\` RENAME TO \`requests\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`requests_created_at_idx\` ON \`requests\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`requests_notified_at_idx\` ON \`requests\` (\`notified_at\`);`)
  await db.run(sql`CREATE INDEX \`requests_updated_at_idx\` ON \`requests\` (\`updated_at\`);`)
}
