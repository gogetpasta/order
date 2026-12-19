CREATE TABLE users (name TEXT PRIMARY KEY, hash TEXT NOT NULL, salt TEXT NOT NULL, joined INTEGER, lastlogin INTEGER, visits INTEGER DEFAULT 1);
--> statement-breakpoint
CREATE TABLE sessions (token TEXT PRIMARY KEY, name TEXT, expires INTEGER);
--> statement-breakpoint
CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, created INTEGER, s INTEGER, deadline INTEGER, sent INTEGER, payload TEXT, nonce TEXT UNIQUE);
--> statement-breakpoint
CREATE TABLE attempts (name TEXT PRIMARY KEY, count INTEGER, untiltime INTEGER);
--> statement-breakpoint
CREATE TABLE config (key TEXT PRIMARY KEY, val TEXT);
CREATE TABLE profiles (name TEXT PRIMARY KEY, customer TEXT NOT NULL, phone TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE logins (eventid TEXT PRIMARY KEY, username TEXT, action TEXT, stamp INTEGER);
