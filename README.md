# Hackathon Problem Selection Website

## 1) Folder Structure

```text
New folder (3)/
├── index.html
├── style.css
├── script.js
└── backend/
    └── Code.gs
```

## 2) Google Sheet Setup

Create one Google Spreadsheet with two sheets:

### Sheet 1: `ProblemStatements`
| A | B | C |
|---|---|---|
| PS ID | Problem Statement | Description |

Example row:
`EDU-01 | AI-powered Automatic Lecture Notes Generator | Generate structured lecture notes automatically from classroom audio or transcripts using NLP.`

### Sheet 2: `SelectedProblems`
| A | B | C |
|---|---|---|
| Timestramp | Team Name | Problem Statement |

## 3) Deploy Google Apps Script Web App

1. Open your Google Spreadsheet.
2. Go to **Extensions → Apps Script**.
3. Delete default code and paste full code from `backend/Code.gs`.
4. Save project.
5. Click **Deploy → New deployment**.
6. Select type: **Web app**.
7. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone with the link
8. Click **Deploy**.
9. Authorize permissions.
10. Copy the **Web App URL**.

## 4) Connect Frontend to Backend

1. Open `script.js`.
2. Replace:
   - `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE`
   with your copied Web App URL.
3. Save file.

## 5) Deploy Frontend to Netlify

### Option A: Drag-and-drop
1. Open Netlify.
2. Create new site using deploy manually.
3. Drag project folder containing `index.html`, `style.css`, `script.js`.

### Option B: Git-based
1. Push project to GitHub.
2. In Netlify, **Add new site → Import from Git**.
3. Select repo.
4. Build command: *(leave empty for static site)*
5. Publish directory: `/`
6. Deploy.

## 6) Data Flow (Sheet → Website → Sheet)

1. On page load, `script.js` sends a JSONP `GET` request with `action=list` to Apps Script Web App.
2. `doGet()` reads `ProblemStatements` and `SelectedProblems` and returns only unselected problems.
3. Frontend populates the dropdown dynamically with returned available rows.
4. User submits team + selected problem.
5. Frontend validates non-empty fields and sends a JSONP `GET` request with `action=select`.
6. Backend verifies PS ID + Problem Statement exists and confirms it is not already selected.
7. If valid:
   - Appends row in `SelectedProblems` as: `Timestramp, Team Name, Problem Statement`
8. Backend returns success JSON.
9. Frontend shows success animation, removes selected problem from dropdown, and resets form.

## 7) Production Notes

- Duplicate selections are prevented by server-side check against `SelectedProblems` entries.
- Empty submissions are blocked by frontend validation.
- If Apps Script URL is not set, frontend shows a clear error.
- JSONP is used to avoid Apps Script CORS restrictions in browser-based static hosting.
- UI is fully responsive and optimized for mobile widths.
