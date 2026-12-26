"""Altair website generator.

  python build.py                                      build the site into _site/
  python build.py serve                                build, then preview at http://localhost:8000
  python build.py new project "Title" -d aeronautics   start a project
  python build.py new report  "Title" -d aerosoft      start a report

Everything you normally edit is in content/ and site.json.
Folders in apps/ are finished web apps. They are published as they are.
"""
import argparse
import datetime as dt
import html
import json
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import quote, unquote, urlparse

import jinja2
import markdown
import yaml

HERE = Path(__file__).resolve().parent
OUT = HERE / "_site"
CONTENT = HERE / "content"
DIVISIONS = ["aeronautics", "astronautics", "aerosoft", "astrosoft"]
STATUSES = ["Planned", "In progress", "Submitted", "Live", "Complete", "Paused"]
KINDS = {"aeronautics": ["aeronautics"], "astronautics": ["astronautics"], "aerosoft": ["aeronautics", "software"], "astrosoft": ["astronautics", "software"]}
HOME_OF = {"aeronautics": "aeronautics/", "astronautics": "astronautics/", "aerosoft": "aeronautics/#aerosoft", "astrosoft": "astronautics/#astrosoft"}
WEB = {"projects": "projects", "reports": "research"}      # content folder -> address on the site
PICTURES = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"}
FILE_TYPES = {".pdf": "PDF", ".step": "CAD model, STEP", ".stp": "CAD model, STEP", ".stl": "3D model, STL", ".obj": "3D model, OBJ", ".glb": "3D model, GLB",
              ".dxf": "Drawing, DXF", ".f3d": "Fusion model", ".sldprt": "SolidWorks part", ".csv": "Data, CSV", ".xlsx": "Spreadsheet", ".docx": "Word document",
              ".pptx": "Slides", ".m": "MATLAB code", ".py": "Python code", ".zip": "ZIP folder", ".mp4": "Video"}


# ---------- reading content ----------
def fail(msg):
    sys.exit(f"\nBuild stopped: {msg}\n")


def read(path):
    """Split a content file into its settings (between the --- lines) and its text."""
    raw = path.read_text(encoding="utf-8-sig").replace("\r\n", "\n")
    m = re.match(r"---\n(.*?)\n---\n?(.*)", raw, re.S)
    if not m:
        fail(f"{path.relative_to(HERE)} must start with settings between two --- lines.")
    try:
        meta = yaml.safe_load(m[1]) or {}
    except yaml.YAMLError as e:
        fail(f"the settings in {path.relative_to(HERE)} could not be read. Text containing a colon needs quotes.\n{e}")
    return meta, m[2]


def render_markdown(text, math=False):
    """Markdown to HTML, with equations, captions and scrollable tables."""
    kept = []

    def keep(s):
        kept.append(s)
        return f"xMATHx{len(kept) - 1}xENDx"

    if math:
        chunks = re.split(r"(```.*?```|`[^`\n]+`)", text, flags=re.S)
        for i in range(0, len(chunks), 2):
            c = re.sub(r"\$\$(.+?)\$\$", lambda m: keep(rf"\[{html.escape(m[1])}\]"), chunks[i], flags=re.S)
            chunks[i] = re.sub(r"(?<![\\$])\$([^$\n]+?)\$", lambda m: keep(rf"\({html.escape(m[1])}\)"), c)
        text = "".join(chunks)
    md = markdown.Markdown(extensions=["tables", "fenced_code", "footnotes", "toc", "attr_list", "md_in_html", "sane_lists"],
                           extension_configs={"toc": {"toc_depth": "2"}})
    out = md.convert(text)
    out = re.sub(r"xMATHx(\d+)xENDx", lambda m: kept[int(m[1])], out)
    out = re.sub(r'<p>(<img[^>]*?) title="([^"]*)"([^>]*>)</p>', r"<figure>\1\3<figcaption>\2</figcaption></figure>", out)
    out = re.sub(r"<table\b(.*?)</table>", r'<div class="scroll"><table\1</table></div>', out, flags=re.S)
    return out, md.toc_tokens


def as_date(v, path):
    if v is None or isinstance(v, dt.date):
        return v
    try:
        return dt.date.fromisoformat(str(v))
    except ValueError:
        fail(f"{path.relative_to(HERE)}: write dates as YYYY-MM-DD, not {v!r}.")


def list_files(folder, titles, skip):
    """Every file in a project folder that is not text or a picture becomes a download."""
    out = []
    for f in sorted(folder.rglob("*")):
        rel = f.relative_to(folder).as_posix()
        if not f.is_file() or f.name.startswith(".") or f.name in ("index.md", "Thumbs.db", "desktop.ini") or f.suffix.lower() in PICTURES or rel in skip:
            continue
        mb = f.stat().st_size / 1e6
        if mb > 95:
            fail(f"{f.relative_to(HERE)} is {mb:.0f} MB. GitHub refuses files over 100 MB, so link to it instead.")
        name = titles.get(rel) or re.sub(r"[-_]+", " ", f.stem).strip()
        out.append({"path": quote(rel), "name": name[:1].upper() + name[1:], "type": FILE_TYPES.get(f.suffix.lower(), f.suffix[1:].upper() or "File"),
                    "size": f"{mb:.1f} MB" if mb >= .1 else f"{max(1, round(mb * 1000))} KB"})
    return out


def load_entries(kind):
    entries = []
    for path in sorted((CONTENT / kind).glob("*/index.md")):
        meta, text = read(path)
        where = path.relative_to(HERE)
        if meta.get("draft"):
            print(f"  skipped draft: {where}")
            continue
        for key in ("title", "division", "summary"):  # the least an entry needs
            if not meta.get(key):
                fail(f"{where} needs a '{key}' in its settings.")
        if meta["division"] not in DIVISIONS:
            fail(f"{where}: division must be one of {', '.join(DIVISIONS)}.")
        if kind == "projects" and meta.get("status") not in STATUSES:
            fail(f"{where}: status must be one of {', '.join(STATUSES)}.")
        for key in ("image", "pdf"):
            if meta.get(key) and not (path.parent / meta[key]).exists():
                fail(f"{where}: {key} is '{meta[key]}', but that file is not in the folder.")
        for key in ("date", "updated"):
            meta[key] = as_date(meta.get(key), path)
        body, toc = render_markdown(text, meta.get("math", False))
        entries.append({**meta, "slug": path.parent.name, "kind": kind, "body": body, "toc": toc, "folder": path.parent, "kinds": KINDS[meta["division"]],
                        "url": f"{WEB[kind]}/{path.parent.name}/", "files": list_files(path.parent, meta.get("files") or {}, {meta.get("pdf")})})
    return sorted(entries, key=lambda e: (e.get("order", 100), -(e["date"] or dt.date.min).toordinal(), e["title"]))


# ---------- writing pages ----------
def build():
    site = json.loads((HERE / "site.json").read_text(encoding="utf-8-sig"))
    site["url"] = (os.environ.get("SITE_URL") or site.get("url") or "").rstrip("/")
    site["year"] = dt.date.today().year
    preview = not site["url"]                               # notes meant only for you show up only in a preview
    base_path = (urlparse(site["url"]).path.rstrip("/") + "/") if site["url"] else "/"

    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(HERE / "static", OUT)
    for app in sorted((HERE / "apps").glob("*/")):
        shutil.copytree(app, OUT / app.name)

    who, text = read(CONTENT / "founder" / "founder.md")
    founder = {**{k: who.get(k) or "" for k in ("name", "role", "photo", "cv", "looking_for")}, "skills": who.get("skills") or [], "body": render_markdown(text)[0]}
    for key in ("photo", "cv"):
        if founder[key]:
            if not (CONTENT / "founder" / founder[key]).exists():
                fail(f"content/founder/founder.md: {key} is '{founder[key]}', but that file is not in content/founder.")
            (OUT / "founder").mkdir(exist_ok=True)
            shutil.copy2(CONTENT / "founder" / founder[key], OUT / "founder")

    projects, reports = load_entries("projects"), load_entries("reports")
    active, later = [p for p in projects if p["status"] != "Planned"], [p for p in projects if p["status"] == "Planned"]
    divisions = {}
    for key in DIVISIONS:
        meta, text = read(CONTENT / "divisions" / f"{key}.md")
        body, _ = render_markdown(text)
        divisions[key] = {**meta, "key": key, "body": body, "url": f"{key}/",
                          "active": [p for p in active if p["division"] == key], "planned": [p for p in later if p["division"] == key]}

    env = jinja2.Environment(loader=jinja2.FileSystemLoader(HERE / "templates"), autoescape=True, trim_blocks=True, lstrip_blocks=True,
                             undefined=jinja2.StrictUndefined)
    env.filters["date"] = lambda d: f"{d.day} {d:%B %Y}"
    svg_cache = {}

    def mark(name):
        """Inline a logo so it takes the colour of the text around it."""
        if name not in svg_cache:
            s = (HERE / "static" / "brand" / f"{name}.svg").read_text(encoding="utf-8")
            s = re.sub(r'fill="#[0-9A-Fa-f]{6}"', 'fill="currentColor"', s)
            svg_cache[name] = re.sub(r' role="img" aria-label="[^"]*"><title>.*?</title>', ' aria-hidden="true" focusable="false">', s)
        return svg_cache[name]

    pattern = (HERE / "templates" / "pattern.svg").read_text(encoding="utf-8")
    env.globals.update(site=site, founder=founder, divisions=divisions, projects=projects, active=active, later=later, reports=reports,
                       home_of=HOME_OF, preview=preview, pattern=pattern, mark=mark, get=lambda e, k: e.get(k))
    pages = []

    def page(path, template, **ctx):
        depth = path.count("/")
        root = ctx.pop("root", "../" * depth or "./")
        target = OUT / path / "index.html" if not path.endswith(".html") else OUT / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(env.get_template(template).render(root=root, path=path, canonical=f"{site['url']}/{path}" if site["url"] else None,
                                                            **ctx), encoding="utf-8")
        if not path.endswith(".html"):
            pages.append(path)

    page("", "home.html", section="home")
    for key in ("aeronautics", "astronautics"):
        page(f"{key}/", "division.html", section=key, d=divisions[key])
    page("projects/", "projects.html", section="projects")
    page("research/", "research.html", section="research")
    page("about/", "about.html", section="about")
    page("contact/", "contact.html", section="contact")
    by_slug = {p["slug"]: p for p in projects}
    for group in (projects, reports):
        for i, e in enumerate(group):
            for f in e["folder"].iterdir():
                if f.name != "index.md":
                    dest = OUT / e["url"] / f.name
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    (shutil.copytree if f.is_dir() else shutil.copy2)(f, dest)
            related = [r for r in reports if r.get("project") == e["slug"]] if e["kind"] == "projects" else [by_slug[e["project"]]] if e.get("project") in by_slug else []
            page(e["url"], "entry.html", section=WEB[e["kind"]], e=e, related=related, before=group[i - 1] if i else None, after=group[i + 1] if i + 1 < len(group) else None)
    page("brand/", "brand.html", section="brand")
    page("404.html", "404.html", section="404", root=base_path)

    (OUT / ".nojekyll").write_text("")
    if site["url"]:
        urls = "".join(f"<url><loc>{site['url']}/{p}</loc></url>" for p in pages)
        (OUT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>', encoding="utf-8")
        (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site['url']}/sitemap.xml\n")
    broken = check_links()
    print(f"Built {len(pages) + 1} pages: {len(projects)} projects, {len(reports)} reports.")
    if not site.get("email"):
        print("Note: no contact email is set in site.json.")
    if broken:
        fail("these links lead nowhere:\n  " + "\n  ".join(broken))


def check_links():
    """Every internal link and file reference must exist in the built site."""
    broken = []
    for f in OUT.rglob("*.html"):
        if f.name == "404.html" or f.relative_to(OUT).parts[0] in {a.name for a in (HERE / "apps").glob("*/")}:
            continue
        for ref in re.findall(r'(?:href|src)="([^"]+)"', f.read_text(encoding="utf-8")):
            if re.match(r"(https?:|mailto:|data:|#)", ref):
                continue
            target = (f.parent / unquote(ref.split("#")[0].split("?")[0])).resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                broken.append(f"{f.relative_to(OUT)} -> {ref}")
    return sorted(set(broken))


# ---------- commands ----------
PROJECT = """---
title: "{title}"
division: {division}
status: In progress      # {statuses}
date: {today}
summary: "One or two sentences anyone could follow: what it is and why it matters."
role: "What you did"
skills: [First skill, Second skill]
# image: cover.jpg       # put the picture in this folder
# team: "Names"
# competition: "Name of the competition"
# math: true             # turn on if you write equations
draft: true              # delete this line when it is ready to publish
---

## The problem

## What I did

## The result

## What I would do next
"""
REPORT = """---
title: "{title}"
division: {division}
type: Technical note     # or Design report, Lab report, Competition submission
number: ALT-TN-{n:03d}
date: {today}
authors: "Your name"
summary: "One or two sentences: the question and the answer."
# project: project-folder-name    # links this report to a project
# pdf: report.pdf                 # put the PDF in this folder to add a download button
math: true
draft: true              # delete this line when it is ready to publish
---

## Summary

## Method

Inline maths looks like $C_L = 2\\pi\\alpha$. A full line looks like this:

$$ L = \\tfrac{{1}}{{2}} \\rho V^2 S C_L $$

## Results

![Describe the plot for people who cannot see it](figure-1.png "Figure 1. The caption goes here.")

## Limits

What the method cannot tell you, and how far off it might be.
"""


def new(kind, title, division):
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    folder = CONTENT / f"{kind}s" / slug
    if folder.exists():
        fail(f"content/{kind}s/{slug} already exists.")
    folder.mkdir(parents=True)
    n = len(list((CONTENT / "reports").glob("*/index.md"))) + 1
    text = (PROJECT if kind == "project" else REPORT).format(title=title.replace('"', "'"), division=division, today=dt.date.today().isoformat(), n=n, statuses=", ".join(STATUSES))
    (folder / "index.md").write_text(text, encoding="utf-8")
    print(f"Created content/{kind}s/{slug}/index.md. Put pictures, PDFs and CAD files in the same folder.")


def serve(port):
    from functools import partial
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    print(f"Preview: http://localhost:{port}  (Ctrl+C to stop)")
    ThreadingHTTPServer(("127.0.0.1", port), partial(SimpleHTTPRequestHandler, directory=str(OUT))).serve_forever()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd")
    s = sub.add_parser("serve"); s.add_argument("--port", type=int, default=8000)
    n = sub.add_parser("new"); n.add_argument("kind", choices=["project", "report"]); n.add_argument("title"); n.add_argument("-d", "--division", choices=DIVISIONS, required=True)
    a = ap.parse_args()
    if a.cmd == "new":
        new(a.kind, a.title, a.division)
    else:
        build()
        if a.cmd == "serve":
            serve(a.port)
