CREATE INDEX "authorShopBooks_updatedAt_idx" ON "authorShopBooks" USING btree ("updatedAt");--> statement-breakpoint
CREATE INDEX "clubPosts_createdAt_idx" ON "clubPosts" USING btree ("createdAt");--> statement-breakpoint
CREATE INDEX "tastingChapters_status_updatedAt_idx" ON "tastingChapters" USING btree ("status","updatedAt");--> statement-breakpoint
CREATE INDEX "tastingChapters_authorId_status_updatedAt_idx" ON "tastingChapters" USING btree ("authorId","status","updatedAt");