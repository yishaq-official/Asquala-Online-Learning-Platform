CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "course_announcements_author_id_idx" ON "course_announcements" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "lesson_notes_lesson_id_idx" ON "lesson_notes" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "payout_requests_settled_by_idx" ON "payout_requests" USING btree ("settled_by");--> statement-breakpoint
CREATE INDEX "platform_settings_updated_by_idx" ON "platform_settings" USING btree ("updated_by");