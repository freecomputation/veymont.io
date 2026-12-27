CREATE TABLE `school_study_sync` (
	`user_id` text PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`snapshot` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `school_accounts`(`user_id`) ON UPDATE no action ON DELETE cascade
);
