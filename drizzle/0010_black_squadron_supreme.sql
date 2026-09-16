CREATE TABLE "tastingComments" (
	"id" text PRIMARY KEY NOT NULL,
	"chapterId" text NOT NULL,
	"userId" text NOT NULL,
	"body" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tastingViews" (
	"userId" text NOT NULL,
	"chapterId" text NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"lastViewedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tastingViews_userId_chapterId_pk" PRIMARY KEY("userId","chapterId")
);
--> statement-breakpoint
ALTER TABLE "tastingComments" ADD CONSTRAINT "tastingComments_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingComments" ADD CONSTRAINT "tastingComments_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingViews" ADD CONSTRAINT "tastingViews_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingViews" ADD CONSTRAINT "tastingViews_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tastingComments_chapterId_idx" ON "tastingComments" USING btree ("chapterId");--> statement-breakpoint
CREATE INDEX "tastingComments_createdAt_idx" ON "tastingComments" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "tastingViews_chapterId_idx" ON "tastingViews" USING btree ("chapterId");