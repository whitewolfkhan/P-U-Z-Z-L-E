import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_game_rooms_players_color" AS ENUM('coral', 'violet', 'aqua', 'sun', 'leaf', 'rose');
  CREATE TYPE "public"."enum_game_rooms_status" AS ENUM('lobby', 'playing', 'completed');
  CREATE TYPE "public"."enum_game_rooms_mode" AS ENUM('multi');
  CREATE TYPE "public"."enum_game_rooms_piece_count" AS ENUM('24', '50', '80');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer
  );
  
  CREATE TABLE "game_rooms_players" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"color" "enum_game_rooms_players_color" NOT NULL,
  	"score" numeric DEFAULT 0 NOT NULL,
  	"moves" numeric DEFAULT 0,
  	"connected" boolean DEFAULT true NOT NULL,
  	"last_seen" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "game_rooms_messages" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"player_id" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"text" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "game_rooms" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"status" "enum_game_rooms_status" DEFAULT 'lobby' NOT NULL,
  	"mode" "enum_game_rooms_mode" DEFAULT 'multi',
  	"image_id" varchar,
  	"piece_count" "enum_game_rooms_piece_count" DEFAULT '24',
  	"level" numeric DEFAULT 1 NOT NULL,
  	"host_id" varchar NOT NULL,
  	"pieces" jsonb NOT NULL,
  	"progress" numeric DEFAULT 0 NOT NULL,
  	"revision" numeric DEFAULT 0,
  	"started_at" timestamp(3) with time zone,
  	"completed_at" timestamp(3) with time zone,
  	"moving_piece_id" varchar,
  	"moving_by" varchar,
  	"moving_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "game_rooms_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer
  );
  
  CREATE TABLE "game_room_commits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"room_id" varchar NOT NULL,
  	"revision" numeric NOT NULL,
  	"key" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "game_room_commits_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer,
  	"game_rooms_id" integer,
  	"game_room_commits_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" integer
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_rooms_players" ADD CONSTRAINT "game_rooms_players_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_rooms_messages" ADD CONSTRAINT "game_rooms_messages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."game_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_rooms_rels" ADD CONSTRAINT "game_rooms_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."game_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_rooms_rels" ADD CONSTRAINT "game_rooms_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_room_commits_rels" ADD CONSTRAINT "game_room_commits_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."game_room_commits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "game_room_commits_rels" ADD CONSTRAINT "game_room_commits_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_game_rooms_fk" FOREIGN KEY ("game_rooms_id") REFERENCES "public"."game_rooms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_game_room_commits_fk" FOREIGN KEY ("game_room_commits_id") REFERENCES "public"."game_room_commits"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "game_rooms_players_order_idx" ON "game_rooms_players" USING btree ("_order");
  CREATE INDEX "game_rooms_players_parent_id_idx" ON "game_rooms_players" USING btree ("_parent_id");
  CREATE INDEX "game_rooms_messages_order_idx" ON "game_rooms_messages" USING btree ("_order");
  CREATE INDEX "game_rooms_messages_parent_id_idx" ON "game_rooms_messages" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "game_rooms_code_idx" ON "game_rooms" USING btree ("code");
  CREATE INDEX "game_rooms_updated_at_idx" ON "game_rooms" USING btree ("updated_at");
  CREATE INDEX "game_rooms_created_at_idx" ON "game_rooms" USING btree ("created_at");
  CREATE INDEX "game_rooms_rels_order_idx" ON "game_rooms_rels" USING btree ("order");
  CREATE INDEX "game_rooms_rels_parent_idx" ON "game_rooms_rels" USING btree ("parent_id");
  CREATE INDEX "game_rooms_rels_path_idx" ON "game_rooms_rels" USING btree ("path");
  CREATE INDEX "game_rooms_rels_admins_id_idx" ON "game_rooms_rels" USING btree ("admins_id");
  CREATE INDEX "game_room_commits_code_idx" ON "game_room_commits" USING btree ("code");
  CREATE INDEX "game_room_commits_room_id_idx" ON "game_room_commits" USING btree ("room_id");
  CREATE INDEX "game_room_commits_revision_idx" ON "game_room_commits" USING btree ("revision");
  CREATE UNIQUE INDEX "game_room_commits_key_idx" ON "game_room_commits" USING btree ("key");
  CREATE INDEX "game_room_commits_updated_at_idx" ON "game_room_commits" USING btree ("updated_at");
  CREATE INDEX "game_room_commits_created_at_idx" ON "game_room_commits" USING btree ("created_at");
  CREATE INDEX "game_room_commits_rels_order_idx" ON "game_room_commits_rels" USING btree ("order");
  CREATE INDEX "game_room_commits_rels_parent_idx" ON "game_room_commits_rels" USING btree ("parent_id");
  CREATE INDEX "game_room_commits_rels_path_idx" ON "game_room_commits_rels" USING btree ("path");
  CREATE INDEX "game_room_commits_rels_admins_id_idx" ON "game_room_commits_rels" USING btree ("admins_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_game_rooms_id_idx" ON "payload_locked_documents_rels" USING btree ("game_rooms_id");
  CREATE INDEX "payload_locked_documents_rels_game_room_commits_id_idx" ON "payload_locked_documents_rels" USING btree ("game_room_commits_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "game_rooms_players" CASCADE;
  DROP TABLE "game_rooms_messages" CASCADE;
  DROP TABLE "game_rooms" CASCADE;
  DROP TABLE "game_rooms_rels" CASCADE;
  DROP TABLE "game_room_commits" CASCADE;
  DROP TABLE "game_room_commits_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TYPE "public"."enum_game_rooms_players_color";
  DROP TYPE "public"."enum_game_rooms_status";
  DROP TYPE "public"."enum_game_rooms_mode";
  DROP TYPE "public"."enum_game_rooms_piece_count";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";`)
}
