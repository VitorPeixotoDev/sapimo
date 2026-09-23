CREATE TABLE "authorClubs" (
	"userId" text PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubCommentLikes" (
	"commentId" text PRIMARY KEY NOT NULL,
	"authorId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubComments" (
	"id" text PRIMARY KEY NOT NULL,
	"postId" text NOT NULL,
	"userId" text NOT NULL,
	"parentId" text,
	"body" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubFollows" (
	"userId" text NOT NULL,
	"authorId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "clubFollows_userId_authorId_pk" PRIMARY KEY("userId","authorId")
);
--> statement-breakpoint
CREATE TABLE "clubPostCovers" (
	"postId" text PRIMARY KEY NOT NULL,
	"bytes" bytea NOT NULL,
	"mime" varchar(16) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubPostLikes" (
	"userId" text NOT NULL,
	"postId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "clubPostLikes_userId_postId_pk" PRIMARY KEY("userId","postId")
);
--> statement-breakpoint
CREATE TABLE "clubPostShares" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"postId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clubPosts" (
	"id" text PRIMARY KEY NOT NULL,
	"authorId" text NOT NULL,
	"body" text NOT NULL,
	"hasCover" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authorClubs" ADD CONSTRAINT "authorClubs_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubCommentLikes" ADD CONSTRAINT "clubCommentLikes_commentId_clubComments_id_fk" FOREIGN KEY ("commentId") REFERENCES "public"."clubComments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubCommentLikes" ADD CONSTRAINT "clubCommentLikes_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubComments" ADD CONSTRAINT "clubComments_postId_clubPosts_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."clubPosts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubComments" ADD CONSTRAINT "clubComments_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubComments" ADD CONSTRAINT "clubComments_parentId_clubComments_id_fk" FOREIGN KEY ("parentId") REFERENCES "public"."clubComments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubFollows" ADD CONSTRAINT "clubFollows_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubFollows" ADD CONSTRAINT "clubFollows_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPostCovers" ADD CONSTRAINT "clubPostCovers_postId_clubPosts_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."clubPosts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPostLikes" ADD CONSTRAINT "clubPostLikes_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPostLikes" ADD CONSTRAINT "clubPostLikes_postId_clubPosts_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."clubPosts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPostShares" ADD CONSTRAINT "clubPostShares_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPostShares" ADD CONSTRAINT "clubPostShares_postId_clubPosts_id_fk" FOREIGN KEY ("postId") REFERENCES "public"."clubPosts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clubPosts" ADD CONSTRAINT "clubPosts_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clubComments_postId_createdAt_idx" ON "clubComments" USING btree ("postId","createdAt");--> statement-breakpoint
CREATE INDEX "clubComments_parentId_idx" ON "clubComments" USING btree ("parentId");--> statement-breakpoint
CREATE INDEX "clubFollows_authorId_idx" ON "clubFollows" USING btree ("authorId");--> statement-breakpoint
CREATE INDEX "clubPostLikes_postId_idx" ON "clubPostLikes" USING btree ("postId");--> statement-breakpoint
CREATE INDEX "clubPostShares_postId_idx" ON "clubPostShares" USING btree ("postId");--> statement-breakpoint
CREATE INDEX "clubPostShares_userId_idx" ON "clubPostShares" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "clubPosts_authorId_createdAt_idx" ON "clubPosts" USING btree ("authorId","createdAt");