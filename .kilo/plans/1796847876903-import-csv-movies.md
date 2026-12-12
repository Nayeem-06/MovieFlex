# Import CSV Movie Data to Website

## Goal
Regenerate `seed_excel_data.js` from the CSV file (`database/movie_filled(Sheet1).csv`) to use Supabase poster URLs and all movie details.

## Current State
- CSV has 100 movies with complete details including Supabase poster URLs
- Current `seed_excel_data.js` was generated from XLSX and uses local poster paths (`assets/images/posters/`)
- Poster images exist in both `movies poster/` and `assets/images/posters/` folders

## Plan
1. Create a Node.js script (`js/seed_from_csv.js`) that:
   - Parses the CSV file
   - Uses Supabase poster URLs from CSV (`poster_url` column)
   - Extracts YouTube embed URLs from trailer search URLs
   - Maps streaming platforms to provider IDs
   - Generates new `seed_excel_data.js` with all 100 movies

2. Run the script to update seed data

3. Verify the website loads movies correctly with Supabase posters

## Key Changes
- Poster paths: Use CSV's `poster_url` (Supabase CDN) instead of local files
- Trailer URLs: Convert YouTube search URLs to embed URLs
- Streaming: Parse platform text to structured provider data

## Files to Create/Modify
- `js/seed_from_csv.js` (new script)
- `js/seed_excel_data.js` (regenerated output)

## Validation
- Run `node js/seed_from_csv.js`
- Open `movie.html?id=<movie_id>` to verify posters load from Supabase
- Check search.html and other pages display all 100 movies