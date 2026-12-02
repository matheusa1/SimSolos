CREATE TYPE "public"."csv_delimiter" AS ENUM(',', ';');--> statement-breakpoint
CREATE TYPE "public"."potassium_unit" AS ENUM('cmolc/dm3', 'mg/dm3');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"is_anonymous" boolean DEFAULT false,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "analysis" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text,
	"sample_label" text,
	"clay_percent" numeric NOT NULL,
	"sand_percent" numeric,
	"silt_percent" numeric,
	"phosphorus_mg_dm3" numeric NOT NULL,
	"carbon_g_dm3" numeric NOT NULL,
	"ph_cacl2" numeric NOT NULL,
	"aluminum" numeric NOT NULL,
	"potential_acidity" numeric NOT NULL,
	"calcium" numeric,
	"magnesium" numeric,
	"calcium_plus_magnesium" numeric,
	"potassium" numeric NOT NULL,
	"potassium_unit" "potassium_unit" NOT NULL,
	"target_base_saturation" numeric NOT NULL,
	"rules_version" text NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_interpreted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analysis_user_content_hash_unique" UNIQUE("user_id","content_hash")
);
--> statement-breakpoint
CREATE TABLE "analysis_correction" (
	"analysis_id" uuid PRIMARY KEY NOT NULL,
	"lime_product_id" text NOT NULL,
	"lime_prnt" numeric NOT NULL,
	"lime_cao_percent" numeric NOT NULL,
	"lime_mgo_percent" numeric NOT NULL,
	"phosphorus_product_id" text NOT NULL,
	"phosphorus_p2o5_percent" numeric NOT NULL,
	"phosphorus_efficiency_percent" numeric NOT NULL,
	"phosphorus_target_mg_dm3" numeric,
	"potassium_product_id" text NOT NULL,
	"potassium_k2o_percent" numeric NOT NULL,
	"potassium_efficiency_percent" numeric NOT NULL,
	"potassium_target_cmolc_dm3" numeric
);
--> statement-breakpoint
CREATE TABLE "analysis_rule_bound" (
	"analysis_id" uuid NOT NULL,
	"rule_id" text NOT NULL,
	"position" integer NOT NULL,
	"upper_bound" numeric NOT NULL,
	CONSTRAINT "analysis_rule_bound_analysis_id_rule_id_position_pk" PRIMARY KEY("analysis_id","rule_id","position")
);
--> statement-breakpoint
CREATE TABLE "user_rule_bound" (
	"user_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"position" integer NOT NULL,
	"upper_bound" numeric NOT NULL,
	CONSTRAINT "user_rule_bound_user_id_rule_id_position_pk" PRIMARY KEY("user_id","rule_id","position")
);
--> statement-breakpoint
CREATE TABLE "csv_template" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"delimiter" "csv_delimiter" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "csv_template_column" (
	"template_id" uuid NOT NULL,
	"element" text NOT NULL,
	"header" text NOT NULL,
	"unit" text NOT NULL,
	CONSTRAINT "csv_template_column_template_id_element_pk" PRIMARY KEY("template_id","element")
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis" ADD CONSTRAINT "analysis_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_correction" ADD CONSTRAINT "analysis_correction_analysis_id_analysis_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."analysis"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "analysis_rule_bound" ADD CONSTRAINT "analysis_rule_bound_analysis_id_analysis_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."analysis"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_rule_bound" ADD CONSTRAINT "user_rule_bound_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "csv_template" ADD CONSTRAINT "csv_template_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "csv_template_column" ADD CONSTRAINT "csv_template_column_template_id_csv_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."csv_template"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_userId_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_userId_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "analysis_user_recent_idx" ON "analysis" USING btree ("user_id","last_interpreted_at" DESC NULLS FIRST,"id");--> statement-breakpoint
CREATE UNIQUE INDEX "csv_template_user_name_unique" ON "csv_template" USING btree ("user_id",lower("name"));