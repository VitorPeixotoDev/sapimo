CREATE TABLE "tastingRatings" (
	"userId" text NOT NULL,
	"chapterId" text NOT NULL,
	"score" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tastingRatings_userId_chapterId_pk" PRIMARY KEY("userId","chapterId")
);
--> statement-breakpoint
ALTER TABLE "tastingRatings" ADD CONSTRAINT "tastingRatings_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tastingRatings" ADD CONSTRAINT "tastingRatings_chapterId_tastingChapters_chapterId_fk" FOREIGN KEY ("chapterId") REFERENCES "public"."tastingChapters"("chapterId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tastingRatings_chapterId_idx" ON "tastingRatings" USING btree ("chapterId");