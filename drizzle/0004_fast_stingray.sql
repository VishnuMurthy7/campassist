CREATE TABLE `knowledgeBaseImages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`entryId` int NOT NULL,
	`imageKey` varchar(512) NOT NULL,
	`imageUrl` varchar(768) NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `knowledgeBaseImages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `knowledgeBaseImages` ADD CONSTRAINT `knowledgeBaseImages_entryId_knowledgeBaseEntries_id_fk` FOREIGN KEY (`entryId`) REFERENCES `knowledgeBaseEntries`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `knowledge_images_entry_idx` ON `knowledgeBaseImages` (`entryId`);
--> statement-breakpoint
INSERT INTO `knowledgeBaseImages` (`entryId`, `imageKey`, `imageUrl`, `sortOrder`)
SELECT legacy.`id`, legacy.`imageKey`, legacy.`imageUrl`, 0
FROM `knowledgeBaseEntries` AS legacy
LEFT JOIN `knowledgeBaseImages` AS photo ON photo.`entryId` = legacy.`id`
WHERE legacy.`imageKey` IS NOT NULL AND legacy.`imageUrl` IS NOT NULL AND photo.`id` IS NULL;
