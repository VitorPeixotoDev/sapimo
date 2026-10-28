CREATE TABLE "communities" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(80) NOT NULL,
	"slug" varchar(80) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"coverImage" text,
	"avatarImage" text,
	"creatorId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communityAvatars" (
	"communityId" text PRIMARY KEY NOT NULL,
	"bytes" "bytea" NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communityCovers" (
	"communityId" text PRIMARY KEY NOT NULL,
	"bytes" "bytea" NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communityMembers" (
	"communityId" text NOT NULL,
	"userId" text NOT NULL,
	"role" varchar(16) DEFAULT 'member' NOT NULL,
	"joinedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "communityMembers_communityId_userId_pk" PRIMARY KEY("communityId","userId")
);
--> statement-breakpoint
CREATE TABLE "communityReplies" (
	"id" text PRIMARY KEY NOT NULL,
	"topicId" text NOT NULL,
	"authorId" text NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communityTopics" (
	"id" text PRIMARY KEY NOT NULL,
	"communityId" text NOT NULL,
	"authorId" text NOT NULL,
	"title" varchar(160) NOT NULL,
	"content" text NOT NULL,
	"isPinned" boolean DEFAULT false NOT NULL,
	"isLocked" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "communities" ADD CONSTRAINT "communities_creatorId_users_id_fk" FOREIGN KEY ("creatorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityAvatars" ADD CONSTRAINT "communityAvatars_communityId_communities_id_fk" FOREIGN KEY ("communityId") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityCovers" ADD CONSTRAINT "communityCovers_communityId_communities_id_fk" FOREIGN KEY ("communityId") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityMembers" ADD CONSTRAINT "communityMembers_communityId_communities_id_fk" FOREIGN KEY ("communityId") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityMembers" ADD CONSTRAINT "communityMembers_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityReplies" ADD CONSTRAINT "communityReplies_topicId_communityTopics_id_fk" FOREIGN KEY ("topicId") REFERENCES "public"."communityTopics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityReplies" ADD CONSTRAINT "communityReplies_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityTopics" ADD CONSTRAINT "communityTopics_communityId_communities_id_fk" FOREIGN KEY ("communityId") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityTopics" ADD CONSTRAINT "communityTopics_authorId_users_id_fk" FOREIGN KEY ("authorId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "communities_slug_idx" ON "communities" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "communities_createdAt_idx" ON "communities" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "communityMembers_userId_idx" ON "communityMembers" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "communityReplies_topicId_idx" ON "communityReplies" USING btree ("topicId");--> statement-breakpoint
CREATE INDEX "communityReplies_topicId_createdAt_idx" ON "communityReplies" USING btree ("topicId","createdAt");--> statement-breakpoint
CREATE INDEX "communityTopics_communityId_idx" ON "communityTopics" USING btree ("communityId");--> statement-breakpoint
CREATE INDEX "communityTopics_communityId_pinned_updated_idx" ON "communityTopics" USING btree ("communityId","isPinned","updatedAt");