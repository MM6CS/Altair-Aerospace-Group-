# Altair Aerospace Group website

## Add a project

1. Double-click `add-project.html`. It opens in your browser.
2. Fill in the form and press **Download**. You get a file called `index.md`.
3. Make a folder in `content/projects/`, using the name the form gives you, and put `index.md` in it.
4. Put pictures, PDFs, CAD files and spreadsheets in the same folder. Every file that isn't a picture appears on the page as a download, with its type and size.
5. For a cover picture, add a line such as `image: cover.jpg` between the two `---` lines in `index.md`.

To change a project, edit its `index.md`. To hide one, add `draft: true` between the `---` lines.

Projects with the status `Planned` go in the "Planned next" list. The other statuses are `In progress`, `Submitted`, `Live`, `Complete` and `Paused`. Use `order: 1`, `order: 2` and so on to choose which comes first.

GitHub refuses any file over 100 MB. Link to those instead.

## Your details

| What | Where |
|---|---|
| Name, introduction, photo, CV, skills, what you're looking for | `content/founder/founder.md` |
| Email, LinkedIn, GitHub | `site.json` |
| Division text | `content/divisions/` |
| Reports and articles | `content/reports/` |

Anything you leave empty stays off the site. Notes in a dashed box that say "Only you can see this note" appear only in a preview, never on the published site.

## See it on your computer

You need Python. The first time, open a terminal in this folder and run:

```
pip install -r requirements.txt
```

Then, each time:

```
python build.py serve
```

Open http://localhost:8000. Press Ctrl+C to stop.

## Publish your changes

1. Save your changes in this folder.
2. Open GitHub Desktop. It lists what changed.
3. Write a short summary, press **Commit to main**, then **Push origin**.

GitHub checks the physics, builds the site and publishes it. That takes a few minutes, and you can watch it on the repository's Actions tab. If a check fails, the live site stays as it was.

## Update the Aerosoft app

The app on the site is a copy, in `apps/aerosoft/`. When you have a new version:

1. In the app's own folder, run `npm run build`.
2. Delete what is in `apps/aerosoft/` and copy in everything from the app's `dist` folder.
3. Change `version` in `content/projects/altair-aerosoft/index.md`.

The Windows installer is over GitHub's 100 MB limit for files. To offer it, add it to a release on GitHub and link to that.

## What the other folders are

| Folder | What it holds |
|---|---|
| `templates/` | Page layouts |
| `static/` | Styles, scripts and logos |
| `tests/` | Checks on the physics. Run them with `node --test "tests/*.test.mjs"` |
