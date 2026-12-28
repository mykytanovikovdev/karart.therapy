import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`booking\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`title\` text,
  	\`lead\` text,
  	\`meeting_title\` text,
  	\`meeting_text\` text,
  	\`thanks_title\` text,
  	\`thanks_text\` text,
  	\`meta_title\` text,
  	\`meta_description\` text,
  	\`meta_image_id\` integer,
  	\`_status\` text DEFAULT 'draft',
  	\`updated_at\` text,
  	\`created_at\` text,
  	FOREIGN KEY (\`meta_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`booking_meta_meta_image_idx\` ON \`booking\` (\`meta_image_id\`);`)
  await db.run(sql`CREATE INDEX \`booking__status_idx\` ON \`booking\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`_booking_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`version_title\` text,
  	\`version_lead\` text,
  	\`version_meeting_title\` text,
  	\`version_meeting_text\` text,
  	\`version_thanks_title\` text,
  	\`version_thanks_text\` text,
  	\`version_meta_title\` text,
  	\`version_meta_description\` text,
  	\`version_meta_image_id\` integer,
  	\`version__status\` text DEFAULT 'draft',
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`latest\` integer,
  	FOREIGN KEY (\`version_meta_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_booking_v_version_meta_version_meta_image_idx\` ON \`_booking_v\` (\`version_meta_image_id\`);`)
  await db.run(sql`CREATE INDEX \`_booking_v_version_version__status_idx\` ON \`_booking_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_booking_v_created_at_idx\` ON \`_booking_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_booking_v_updated_at_idx\` ON \`_booking_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_booking_v_latest_idx\` ON \`_booking_v\` (\`latest\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`booking\`;`)
  await db.run(sql`DROP TABLE \`_booking_v\`;`)
}
