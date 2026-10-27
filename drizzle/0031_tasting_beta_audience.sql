CREATE TABLE "tastingBetaGrants" (
	"chapterId" text NOT NULL,
	"readerId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tastingBetaGrants_chapterId_readerId_pk" PRIMARY KEY("chapterId","readerId")
);
--> statement-breakpoint
ALTER TABLE "tastingChapters" ADD COLUMN "audience" varchar(16) DEFAULT 'public' NOT NULL;--> statement-breakpoint
ALTER TABLE "tastingBetaGrants" ADD CONSTRAINT "tastingBetaGrants_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingBetaGrants" ADD CONSTRAINT "tastingBetaGrants_readerId_users_id_fk" FOREIGN KEY ("readerId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tastingBetaGrants_readerId_idx" ON "tastingBetaGrants" USING btree ("readerId");--> statement-breakpoint
CREATE INDEX "tastingChapters_audience_status_idx" ON "tastingChapters" USING btree ("audience","status");