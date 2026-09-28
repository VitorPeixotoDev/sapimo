CREATE TABLE "authorShopBooks" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"synopsis" text DEFAULT '' NOT NULL,
	"pageCount" integer,
	"isbn" varchar(17),
	"hasCover" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "authorShopChannels" (
	"id" text PRIMARY KEY NOT NULL,
	"bookId" text NOT NULL,
	"kind" varchar(32) NOT NULL,
	"url" text,
	"whatsapp" varchar(16),
	"priceCents" integer,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "authorShopCovers" (
	"bookId" text PRIMARY KEY NOT NULL,
	"bytes" bytea NOT NULL,
	"mime" varchar(32) NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "authorShopBooks" ADD CONSTRAINT "authorShopBooks_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorShopChannels" ADD CONSTRAINT "authorShopChannels_bookId_authorShopBooks_id_fk" FOREIGN KEY ("bookId") REFERENCES "public"."authorShopBooks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "authorShopCovers" ADD CONSTRAINT "authorShopCovers_bookId_authorShopBooks_id_fk" FOREIGN KEY ("bookId") REFERENCES "public"."authorShopBooks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "authorShopBooks_userId_updatedAt_idx" ON "authorShopBooks" USING btree ("userId","updatedAt");--> statement-breakpoint
CREATE UNIQUE INDEX "authorShopChannels_bookId_kind_idx" ON "authorShopChannels" USING btree ("bookId","kind");