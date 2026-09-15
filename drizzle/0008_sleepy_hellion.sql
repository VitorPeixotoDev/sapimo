CREATE TABLE "tastingChapters" (
	"chapterId" text PRIMARY KEY NOT NULL,
	"manuscriptId" text NOT NULL,
	"authorId" text NOT NULL,
	"bookTitle" text NOT NULL,
	"chapterTitle" text NOT NULL,
	"authorName" text NOT NULL,
	"content" jsonb NOT NULL,
	"excerpt" text NOT NULL,
	"wordCount" integer NOT NULL,
	"truncated" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tastingChapters" ADD CONSTRAINT "tastingChapters_chapterId_chapters_id_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."chapters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingChapters" ADD CONSTRAINT "tastingChapters_manuscriptId_documents_id_fk" FOREIGN KEY ("manuscriptId") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingChapters" ADD CONSTRAINT "tastingChapters_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tastingChapters_manuscriptId_idx" ON "tastingChapters" USING btree ("manuscriptId");--> statement-breakpoint
CREATE INDEX "tastingChapters_updatedAt_idx" ON "tastingChapters" USING btree ("updatedAt");