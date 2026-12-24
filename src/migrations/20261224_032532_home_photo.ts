import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`ALTER TABLE \`home\` ADD \`photo_above_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`home_photo_above_idx\` ON \`home\` (\`photo_above_id\`);`)
  await db.run(sql`ALTER TABLE \`_home_v\` ADD \`version_photo_above_id\` integer REFERENCES media(id) ON DELETE set null;`)
  await db.run(sql`CREATE INDEX \`_home_v_version_version_photo_above_idx\` ON \`_home_v\` (\`version_photo_above_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_home\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text,
  	\`lead\` text,
  	\`slogan\` text,
  	\`portrait_id\` integer,
  	\`photo_id\` integer,
  	\`requests_title\` text,
  	\`requests_items\` text,
  	\`requests_text\` text,
  	\`art_therapy_title\` text,
  	\`art_therapy_highlight\` text,
  	\`art_therapy_text\` text,
  	\`art_therapy_note_title\` text,
  	\`art_therapy_note_text\` text,
  	\`methods_title\` text,
  	\`start_title\` text,
  	\`start_steps\` text,
  	\`closing_title\` text,
  	\`closing_text\` text,
  	\`meta_title\` text,
  	\`meta_description\` text,
  	\`meta_image_id\` integer,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`photo_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`meta_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new_home\`("id", "title", "lead", "slogan", "portrait_id", "photo_id", "requests_title", "requests_items", "requests_text", "art_therapy_title", "art_therapy_highlight", "art_therapy_text", "art_therapy_note_title", "art_therapy_note_text", "methods_title", "start_title", "start_steps", "closing_title", "closing_text", "meta_title", "meta_description", "meta_image_id", "_status", "updated_at", "created_at") SELECT "id", "title", "lead", "slogan", "portrait_id", "photo_id", "requests_title", "requests_items", "requests_text", "art_therapy_title", "art_therapy_highlight", "art_therapy_text", "art_therapy_note_title", "art_therapy_note_text", "methods_title", "start_title", "start_steps", "closing_title", "closing_text", "meta_title", "meta_description", "meta_image_id", "_status", "updated_at", "created_at" FROM \`home\`;`)
  await db.run(sql`DROP TABLE \`home\`;`)
  await db.run(sql`ALTER TABLE \`__new_home\` RENAME TO \`home\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`home_portrait_idx\` ON \`home\` (\`portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`home_photo_idx\` ON \`home\` (\`photo_id\`);`)
  await db.run(sql`CREATE INDEX \`home_meta_meta_image_idx\` ON \`home\` (\`meta_image_id\`);`)
  await db.run(sql`CREATE INDEX \`home__status_idx\` ON \`home\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`__new__home_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_title\` text,
  	\`version_lead\` text,
  	\`version_slogan\` text,
  	\`version_portrait_id\` integer,
  	\`version_photo_id\` integer,
  	\`version_requests_title\` text,
  	\`version_requests_items\` text,
  	\`version_requests_text\` text,
  	\`version_art_therapy_title\` text,
  	\`version_art_therapy_highlight\` text,
  	\`version_art_therapy_text\` text,
  	\`version_art_therapy_note_title\` text,
  	\`version_art_therapy_note_text\` text,
  	\`version_methods_title\` text,
  	\`version_start_title\` text,
  	\`version_start_steps\` text,
  	\`version_closing_title\` text,
  	\`version_closing_text\` text,
  	\`version_meta_title\` text,
  	\`version_meta_description\` text,
  	\`version_meta_image_id\` integer,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`version_portrait_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_photo_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_meta_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`INSERT INTO \`__new__home_v\`("id", "version_title", "version_lead", "version_slogan", "version_portrait_id", "version_photo_id", "version_requests_title", "version_requests_items", "version_requests_text", "version_art_therapy_title", "version_art_therapy_highlight", "version_art_therapy_text", "version_art_therapy_note_title", "version_art_therapy_note_text", "version_methods_title", "version_start_title", "version_start_steps", "version_closing_title", "version_closing_text", "version_meta_title", "version_meta_description", "version_meta_image_id", "version__status", "version_updated_at", "version_created_at", "created_at", "updated_at", "latest") SELECT "id", "version_title", "version_lead", "version_slogan", "version_portrait_id", "version_photo_id", "version_requests_title", "version_requests_items", "version_requests_text", "version_art_therapy_title", "version_art_therapy_highlight", "version_art_therapy_text", "version_art_therapy_note_title", "version_art_therapy_note_text", "version_methods_title", "version_start_title", "version_start_steps", "version_closing_title", "version_closing_text", "version_meta_title", "version_meta_description", "version_meta_image_id", "version__status", "version_updated_at", "version_created_at", "created_at", "updated_at", "latest" FROM \`_home_v\`;`)
  await db.run(sql`DROP TABLE \`_home_v\`;`)
  await db.run(sql`ALTER TABLE \`__new__home_v\` RENAME TO \`_home_v\`;`)
  await db.run(sql`CREATE INDEX \`_home_v_version_version_portrait_idx\` ON \`_home_v\` (\`version_portrait_id\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_version_version_photo_idx\` ON \`_home_v\` (\`version_photo_id\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_version_meta_version_meta_image_idx\` ON \`_home_v\` (\`version_meta_image_id\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_version_version__status_idx\` ON \`_home_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_created_at_idx\` ON \`_home_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_updated_at_idx\` ON \`_home_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_home_v_latest_idx\` ON \`_home_v\` (\`latest\`);`)
}
