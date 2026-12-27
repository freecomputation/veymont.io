CREATE TABLE `school_lounge_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`author` text NOT NULL,
	`room` text NOT NULL,
	`parent_id` text,
	`body` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`created_at` integer NOT NULL,
	`reviewer_id` text,
	`review_note` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `school_lounge_room` ON `school_lounge_messages` (`room`,`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `school_lounge_owner` ON `school_lounge_messages` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `school_paper_audits` (
	`paper_id` text NOT NULL,
	`revision` integer NOT NULL,
	`version` text NOT NULL,
	`status` text NOT NULL,
	`findings` text DEFAULT '[]' NOT NULL,
	`review_month` text NOT NULL,
	`reviewer_id` text,
	`review_note` text DEFAULT '' NOT NULL,
	`rubric` text DEFAULT '{}' NOT NULL,
	`reviewed_at` integer,
	`released_at` integer,
	PRIMARY KEY(`paper_id`, `revision`),
	FOREIGN KEY (`paper_id`) REFERENCES `school_papers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `school_audit_queue` ON `school_paper_audits` (`status`,`review_month`);--> statement-breakpoint
CREATE TABLE `school_release_rounds` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`reviewer_id` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `school_release_month` ON `school_release_rounds` (`month`);--> statement-breakpoint
CREATE TABLE `school_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`reason` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	`resolved_by` text,
	`resolution` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `school_report_once` ON `school_reports` (`user_id`,`target_kind`,`target_id`);--> statement-breakpoint
CREATE INDEX `school_reports_queue` ON `school_reports` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `school_reviewers` (
	`user_id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `school_accounts`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `school_discussion` ADD `status` text DEFAULT 'queued' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_discussion` ADD `reviewer_id` text;--> statement-breakpoint
ALTER TABLE `school_discussion` ADD `review_note` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_papers` ADD `milestone_id` text DEFAULT 'independent' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_papers` ADD `evidence` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_revisions` ADD `author` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_revisions` ADD `course_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_revisions` ADD `milestone_id` text DEFAULT 'independent' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_revisions` ADD `evidence` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
-- Preserve existing drafts and history; earlier publication is not an audit approval.
UPDATE school_revisions SET author=(SELECT author FROM school_papers WHERE id=paper_id),course_id=(SELECT course_id FROM school_papers WHERE id=paper_id);
--> statement-breakpoint
UPDATE school_papers SET published=0;
--> statement-breakpoint
INSERT INTO school_paper_audits (paper_id,revision,version,status,findings,review_month)
SELECT id,revision,'kjv-research-audit-1','changes_requested','["This earlier manuscript needs an evidence ledger and submission through the new review process."]',strftime('%Y-%m','now') FROM school_papers;
