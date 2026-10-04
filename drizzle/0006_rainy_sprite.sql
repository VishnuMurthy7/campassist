CREATE TABLE `studentAccounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`collegeId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(320) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`passwordChangedByStudent` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp,
	CONSTRAINT `studentAccounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `students_college_email_unq` UNIQUE(`collegeId`,`email`)
);
--> statement-breakpoint
CREATE TABLE `studentPasswordResets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `studentPasswordResets_id` PRIMARY KEY(`id`),
	CONSTRAINT `studentPasswordResets_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `studentSessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`studentId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastSeenAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `studentSessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `studentSessions_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `complaints` ADD `studentId` int;--> statement-breakpoint
ALTER TABLE `complaints` ADD `visitorId` varchar(64);--> statement-breakpoint
ALTER TABLE `studentAccounts` ADD CONSTRAINT `studentAccounts_collegeId_colleges_id_fk` FOREIGN KEY (`collegeId`) REFERENCES `colleges`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studentPasswordResets` ADD CONSTRAINT `studentPasswordResets_studentId_studentAccounts_id_fk` FOREIGN KEY (`studentId`) REFERENCES `studentAccounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `studentSessions` ADD CONSTRAINT `studentSessions_studentId_studentAccounts_id_fk` FOREIGN KEY (`studentId`) REFERENCES `studentAccounts`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `student_accounts_college_idx` ON `studentAccounts` (`collegeId`);--> statement-breakpoint
CREATE INDEX `student_resets_student_idx` ON `studentPasswordResets` (`studentId`);--> statement-breakpoint
CREATE INDEX `student_resets_expiry_idx` ON `studentPasswordResets` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `student_sessions_student_idx` ON `studentSessions` (`studentId`);--> statement-breakpoint
CREATE INDEX `student_sessions_expiry_idx` ON `studentSessions` (`expiresAt`);--> statement-breakpoint
ALTER TABLE `complaints` ADD CONSTRAINT `complaints_studentId_studentAccounts_id_fk` FOREIGN KEY (`studentId`) REFERENCES `studentAccounts`(`id`) ON DELETE set null ON UPDATE no action;