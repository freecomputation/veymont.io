CREATE TABLE `research_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`record_id` text NOT NULL,
	`object_key` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`sha256` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`record_id`) REFERENCES `research_records`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `research_asset_record` ON `research_assets` (`record_id`);--> statement-breakpoint
CREATE TABLE `research_desk` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`target` text DEFAULT '' NOT NULL,
	`references` text DEFAULT '[]' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `research_desk_owner` ON `research_desk` (`user_id`,`kind`,`updated_at`);--> statement-breakpoint
CREATE TABLE `research_errata` (
	`id` text PRIMARY KEY NOT NULL,
	`target` text NOT NULL,
	`old_claim` text NOT NULL,
	`corrected_claim` text NOT NULL,
	`evidence` text NOT NULL,
	`supersedes` text,
	`reviewer_id` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `research_errata_target` ON `research_errata` (`target`,`created_at`);--> statement-breakpoint
CREATE TABLE `research_records` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`slug` text NOT NULL,
	`draft` text NOT NULL,
	`published` text,
	`revision` integer DEFAULT 1 NOT NULL,
	`published_revision` integer,
	`author_id` text NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `research_record_path` ON `research_records` (`kind`,`slug`);--> statement-breakpoint
CREATE INDEX `research_record_public` ON `research_records` (`kind`,`published_revision`);--> statement-breakpoint
CREATE TABLE `research_versions` (
	`record_id` text NOT NULL,
	`revision` integer NOT NULL,
	`data` text NOT NULL,
	`reviewer_id` text NOT NULL,
	`review_note` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`record_id`, `revision`),
	FOREIGN KEY (`record_id`) REFERENCES `research_records`(`id`) ON UPDATE no action ON DELETE no action
);
