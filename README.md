# Notes App

A modern notes dashboard built with **HTML5, CSS3 and Vanilla JavaScript** (no frameworks, no build step).

## Features
- Add, edit and delete notes (with delete confirmation)
- Search by title or content
- Pin notes and mark favorites
- Categories: Personal, Work, Study, Ideas, Other
- 6 card colors
- Created / edited date and time on every note
- Filter by category, pinned or favorites; sort newest or oldest
- Total and filtered note counts
- Light and dark mode (remembers your choice)
- Auto-save with `localStorage`
- Responsive layout with a slide-in sidebar on mobile

## Project structure
```
Notes-App/
├── index.html
├── style.css
├── script.js
├── README.md
└── .gitignore
```

## Run locally
**Option 1 – VS Code Live Server**
1. Install [VS Code](https://code.visualstudio.com/) and the **Live Server** extension (Ritwick Dey).
2. Open the `Notes-App` folder via *File → Open Folder*.
3. Right-click `index.html` and choose **Open with Live Server**.

**Option 2 – No setup:** double-click `index.html`.

## Upload to GitHub
```bash
cd Notes-App
git init
git add .
git commit -m "Initial commit: Notes App"
git branch -M main
git remote add origin https://github.com/<your-username>/Notes-App.git
git push -u origin main
```
To host it free, open the repo's **Settings → Pages**, pick the `main` branch and `/ (root)`.

## Notes
Data is stored in your browser only (`localStorage`), so clearing site data removes your notes.
