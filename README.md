# Availability Tool

## Setup (Supabase)
1. Create a Supabase project.
2. Create a table named `availability_entries` with columns:
   - `id` uuid primary key (default `gen_random_uuid()`)
   - `calendar_code` text
   - `name` text (nullable)
   - `date` date
   - `start_time` time
   - `end_time` time
   - `timezone` text
   - `created_at` timestamp with time zone (default `now()`)
3. Enable Row Level Security and add policies:
   - Allow `select` for all rows.
   - Allow `insert` for all rows.

## Configure
Update `src/config.js` with your Supabase URL and anon key.

## Run
Open `src/index.html` in a browser or serve the folder with any static server.
