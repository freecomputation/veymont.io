CREATE TABLE `school_appreciations` (
	`paper_id` text NOT NULL,
	`user_id` text NOT NULL,
	PRIMARY KEY(`paper_id`, `user_id`),
	FOREIGN KEY (`paper_id`) REFERENCES `school_papers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `school_discussion` (
	`id` text PRIMARY KEY NOT NULL,
	`paper_id` text NOT NULL,
	`user_id` text NOT NULL,
	`author` text NOT NULL,
	`kind` text NOT NULL,
	`body` text NOT NULL,
	`revision` integer NOT NULL,
	`resolved` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`paper_id`) REFERENCES `school_papers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `school_discussion_paper` ON `school_discussion` (`paper_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `school_review_once` ON `school_discussion` (`paper_id`,`user_id`,`revision`,`kind`);--> statement-breakpoint
CREATE TABLE `school_exams` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`course_id` text NOT NULL,
	`score` integer NOT NULL,
	`version` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `school_exams_owner_course` ON `school_exams` (`user_id`,`course_id`);--> statement-breakpoint
CREATE TABLE `school_papers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`author` text NOT NULL,
	`course_id` text NOT NULL,
	`title` text NOT NULL,
	`abstract` text NOT NULL,
	`body` text NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`published` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `school_papers_visibility` ON `school_papers` (`published`,`updated_at`);--> statement-breakpoint
CREATE INDEX `school_papers_owner` ON `school_papers` (`user_id`);--> statement-breakpoint
CREATE TABLE `school_progress` (
	`user_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`completed_at` integer,
	`note` text DEFAULT '' NOT NULL,
	`review_due` integer,
	`review_count` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`user_id`, `lesson_id`)
);
--> statement-breakpoint
CREATE TABLE `school_revisions` (
	`paper_id` text NOT NULL,
	`revision` integer NOT NULL,
	`title` text NOT NULL,
	`abstract` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`paper_id`, `revision`),
	FOREIGN KEY (`paper_id`) REFERENCES `school_papers`(`id`) ON UPDATE no action ON DELETE no action
);
