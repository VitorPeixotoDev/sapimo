CREATE TABLE "communityCategories" (
	"id" text PRIMARY KEY NOT NULL,
	"label" varchar(60) NOT NULL,
	"labelKey" varchar(80) NOT NULL,
	"group" varchar(40) NOT NULL,
	"sort" integer DEFAULT 1000 NOT NULL,
	"createdBy" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communityCategoryLinks" (
	"communityId" text NOT NULL,
	"categoryId" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "communityCategoryLinks_communityId_categoryId_pk" PRIMARY KEY("communityId","categoryId")
);
--> statement-breakpoint
ALTER TABLE "communityCategories" ADD CONSTRAINT "communityCategories_createdBy_users_id_fk" FOREIGN KEY ("createdBy") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityCategoryLinks" ADD CONSTRAINT "communityCategoryLinks_communityId_communities_id_fk" FOREIGN KEY ("communityId") REFERENCES "public"."communities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communityCategoryLinks" ADD CONSTRAINT "communityCategoryLinks_categoryId_communityCategories_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."communityCategories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "communityCategories_labelKey_idx" ON "communityCategories" USING btree ("labelKey");--> statement-breakpoint
CREATE INDEX "communityCategoryLinks_categoryId_idx" ON "communityCategoryLinks" USING btree ("categoryId");