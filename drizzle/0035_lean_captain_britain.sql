CREATE TABLE "communityTopicReads" (
	"userId" text NOT NULL,
	"topicId" text NOT NULL,
	"seenAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "communityTopicReads_userId_topicId_pk" PRIMARY KEY("userId","topicId")
);
--> statement-breakpoint
ALTER TABLE "communityTopicReads" ADD CONSTRAINT "communityTopicReads_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityTopicReads" ADD CONSTRAINT "communityTopicReads_topicId_communityTopics_id_fk" FOREIGN KEY ("topicId") REFERENCES "public"."communityTopics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "communityTopicReads_topicId_idx" ON "communityTopicReads" USING btree ("topicId");--> statement-breakpoint
INSERT INTO "communityTopicReads" ("userId", "topicId", "seenAt")
SELECT participant."userId", participant."topicId", now()
FROM (
	SELECT "authorId" AS "userId", "id" AS "topicId" FROM "communityTopics"
	UNION
	SELECT "authorId" AS "userId", "topicId" FROM "communityReplies"
) AS participant
ON CONFLICT ("userId", "topicId") DO NOTHING;