# Book Recommendation Blog (Static demo)

This is a small static Book Recommendation Blog built to run locally as a single-page app. It stores recommendations in your browser's localStorage and provides features to add, edit, delete, search, filter by tags, sort, and export/import JSON data.

Files:
- `INDEX.HTML` — main page (loads CSS and JS)
- `styles.css` — simple responsive styles
- `script.js` — client-side logic (localStorage, rendering, export/import)

How to run locally:
1. Open `INDEX.HTML` in your browser (double-click or right-click → Open with > your browser).
2. The app stores recommendations in localStorage under the key `book_recs_v1`.

Optional: run the Node/Express backend (persistent storage)

1. Make sure you have Node.js (16+) installed.
2. In a terminal, change into this folder and install dependencies:

```powershell
cd "c:\Users\91756\Desktop\BRB"
npm install
```

3. Start the server:

```powershell
npm start
```

4. Open http://localhost:3000 in your browser. The frontend will automatically use the API when available. The server creates a `data.db` SQLite file and seeds sample data if the DB is empty.

Notes:
- The backend serves the static files from the same folder, so you can continue to edit `INDEX.HTML`, `styles.css`, and `script.js` and refresh the browser to see changes.
- To reset the DB delete `data.db` and restart the server.

Quick usage:
- Click **+ Add Recommendation** to add a book.
- Use the search box to find by title, author, notes, or tags.
- Filter by tag or sort by rating/newest.
- Use Export JSON to save a backup; Import to merge JSON arrays exported from this app.

Next steps / optional improvements:
- Add a server (Node/Express) and persistent storage (SQLite/Postgres) for multi-user support.
- Add user authentication for private collections.
- Integrate Markdown rendering for richer reviews.
- Add unit tests and automated build tooling.

If you'd like, I can:
- Add a Node/Express backend and API with a simple SQLite database.
- Add deployment instructions for Netlify/Vercel.
- Convert this to a JAMstack workflow using a headless CMS.

Tell me which direction you prefer and I'll implement it next.
