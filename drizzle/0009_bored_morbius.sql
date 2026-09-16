CREATE TABLE "librarySaves" (
	"userId" text NOT NULL,
	"chapterId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "librarySaves_userId_chapterId_pk" PRIMARY KEY("userId","chapterId")
);
--> statement-breakpoint
ALTER TABLE "librarySaves" ADD CONSTRAINT "librarySaves_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "librarySaves" ADD CONSTRAINT "librarySaves_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "librarySaves_userId_idx" ON "librarySaves" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "librarySaves_chapterId_idx" ON "librarySaves" USING btree ("chapterId");