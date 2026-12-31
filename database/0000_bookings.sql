CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`request` text NOT NULL,
	`owner` text NOT NULL,
	`payload` text NOT NULL,
	`pickup` integer NOT NULL,
	`created` integer NOT NULL,
	`cancelled` integer,
	`notice` text NOT NULL,
	`cancellation_notice` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_request_unique` ON `bookings` (`request`);--> statement-breakpoint
CREATE INDEX `by_owner` ON `bookings` (`owner`,`created`);--> statement-breakpoint
CREATE INDEX `by_creation` ON `bookings` (`created`);