CREATE TABLE profiles (name TEXT PRIMARY KEY, customer TEXT NOT NULL, phone TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE logins (eventid TEXT PRIMARY KEY, username TEXT, action TEXT, stamp INTEGER);
