CREATE TYPE "public"."sampling_sample_status" AS ENUM('ok', 'incomplete', 'error');--> statement-breakpoint
CREATE TABLE "sampling" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"property_id" uuid,
	"file_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sampling_sample" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sampling_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"name" text NOT NULL,
	"status" "sampling_sample_status" NOT NULL,
	"values" jsonb NOT NULL,
	"calculated" jsonb NOT NULL,
	"format_version" integer DEFAULT 1 NOT NULL,
	"location" geography(Point,4326),
	CONSTRAINT "sampling_sample_position_unique" UNIQUE("sampling_id","position")
);
--> statement-breakpoint
ALTER TABLE "sampling" ADD CONSTRAINT "sampling_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sampling" ADD CONSTRAINT "sampling_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sampling_sample" ADD CONSTRAINT "sampling_sample_sampling_id_sampling_id_fk" FOREIGN KEY ("sampling_id") REFERENCES "public"."sampling"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sampling_user_recent_idx" ON "sampling" USING btree ("user_id","updated_at" DESC NULLS FIRST,"id");--> statement-breakpoint
CREATE INDEX "sampling_property_idx" ON "sampling" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "sampling_sample_sampling_idx" ON "sampling_sample" USING btree ("sampling_id");--> statement-breakpoint
CREATE INDEX "sampling_sample_location_idx" ON "sampling_sample" USING gist ("location");