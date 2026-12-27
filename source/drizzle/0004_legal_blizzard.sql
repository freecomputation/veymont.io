ALTER TABLE `school_lounge_messages` ADD `verse_id` text;--> statement-breakpoint
CREATE INDEX `school_lounge_verse` ON `school_lounge_messages` (`verse_id`,`room`,`status`,`created_at`);