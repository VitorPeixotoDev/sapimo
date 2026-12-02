CREATE TABLE "reviewClubs" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"creatorId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviewClubFollows" (
	"clubId" text NOT NULL,
	"userId" text NOT NULL,
	"role" varchar(16) DEFAULT 'follower' NOT NULL,
	"followedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reviewClubFollows_clubId_userId_pk" PRIMARY KEY("clubId","userId")
);
--> statement-breakpoint
CREATE TABLE "reviewClubReviews" (
	"id" text PRIMARY KEY NOT NULL,
	"clubId" text NOT NULL,
	"authorId" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"content" text NOT NULL,
	"coverImage" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviewClubReviewCovers" (
	"reviewId" text PRIMARY KEY NOT NULL,
	"bytes" "bytea" NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviewClubReviewLoves" (
	"reviewId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reviewClubReviewLoves_reviewId_userId_pk" PRIMARY KEY("reviewId","userId")
);
--> statement-breakpoint
CREATE TABLE "reviewClubComments" (
	"id" text PRIMARY KEY NOT NULL,
	"reviewId" text NOT NULL,
	"authorId" text NOT NULL,
	"parentId" text,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviewClubCommentLoves" (
	"commentId" text NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "reviewClubCommentLoves_commentId_userId_pk" PRIMARY KEY("commentId","userId")
);
--> statement-breakpoint
ALTER TABLE "reviewClubs" ADD CONSTRAINT "reviewClubs_creatorId_users_id_fk" FOREIGN KEY ("creatorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubFollows" ADD CONSTRAINT "reviewClubFollows_clubId_reviewClubs_id_fk" FOREIGN KEY ("clubId") REFERENCES "public"."reviewClubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubFollows" ADD CONSTRAINT "reviewClubFollows_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubReviews" ADD CONSTRAINT "reviewClubReviews_clubId_reviewClubs_id_fk" FOREIGN KEY ("clubId") REFERENCES "public"."reviewClubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubReviews" ADD CONSTRAINT "reviewClubReviews_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubReviewCovers" ADD CONSTRAINT "reviewClubReviewCovers_reviewId_reviewClubReviews_id_fk" FOREIGN KEY ("reviewId") REFERENCES "public"."reviewClubReviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubReviewLoves" ADD CONSTRAINT "reviewClubReviewLoves_reviewId_reviewClubReviews_id_fk" FOREIGN KEY ("reviewId") REFERENCES "public"."reviewClubReviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubReviewLoves" ADD CONSTRAINT "reviewClubReviewLoves_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubComments" ADD CONSTRAINT "reviewClubComments_reviewId_reviewClubReviews_id_fk" FOREIGN KEY ("reviewId") REFERENCES "public"."reviewClubReviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubComments" ADD CONSTRAINT "reviewClubComments_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubComments" ADD CONSTRAINT "reviewClubComments_parentId_reviewClubComments_id_fk" FOREIGN KEY ("parentId") REFERENCES "public"."reviewClubComments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubCommentLoves" ADD CONSTRAINT "reviewClubCommentLoves_commentId_reviewClubComments_id_fk" FOREIGN KEY ("commentId") REFERENCES "public"."reviewClubComments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviewClubCommentLoves" ADD CONSTRAINT "reviewClubCommentLoves_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reviewClubs_slug_idx" ON "reviewClubs" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "reviewClubs_creatorId_idx" ON "reviewClubs" USING btree ("creatorId");--> statement-breakpoint
CREATE INDEX "reviewClubs_createdAt_idx" ON "reviewClubs" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "reviewClubFollows_userId_idx" ON "reviewClubFollows" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "reviewClubReviews_clubId_createdAt_idx" ON "reviewClubReviews" USING btree ("clubId","createdAt");--> statement-breakpoint
CREATE INDEX "reviewClubReviews_authorId_idx" ON "reviewClubReviews" USING btree ("authorId");--> statement-breakpoint
CREATE INDEX "reviewClubReviewLoves_userId_idx" ON "reviewClubReviewLoves" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "reviewClubComments_reviewId_createdAt_idx" ON "reviewClubComments" USING btree ("reviewId","createdAt");--> statement-breakpoint
CREATE INDEX "reviewClubComments_parentId_idx" ON "reviewClubComments" USING btree ("parentId");--> statement-breakpoint
CREATE INDEX "reviewClubComments_authorId_idx" ON "reviewClubComments" USING btree ("authorId");--> statement-breakpoint
CREATE INDEX "reviewClubCommentLoves_userId_idx" ON "reviewClubCommentLoves" USING btree ("userId");
