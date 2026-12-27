CREATE TABLE `school_owner_grants` (
	`grant_id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`applied_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `school_staff_factors` (
	`user_id` text PRIMARY KEY NOT NULL,
	`secret` text,
	`pending_secret` text,
	`pending_expires` integer DEFAULT 0 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`last_step` integer DEFAULT -1 NOT NULL,
	`recovery_hash` text,
	`active` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `school_accounts`(`user_id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `school_sessions` ADD `created_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `school_sessions` ADD `device_label` text DEFAULT 'Earlier session' NOT NULL;--> statement-breakpoint
ALTER TABLE `school_sessions` ADD `password_verified_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `school_sessions` ADD `mfa_verified_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `school_sessions` ADD `mfa_version` integer DEFAULT 0 NOT NULL;