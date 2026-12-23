"""Checks every page: tags balance, ids are unique, internal links, anchors and files exist, the sitemap
matches the pages. A noindex page fails: this repo is public, so noindex hides nothing. Stdlib only."""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
SITE = "https://hollishospitality.com"
VOID = set("area base br col embed hr img input link meta source track wbr".split())
OPTIONAL_END = set("p li dt dd option tr td th thead tbody tfoot".split())


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.stack, self.ids, self.links, self.errors, self.noindex = [], set(), [], [], False
        self.feed(text)
        self.close()
        self.errors += [f"<{t}> on line {n} is never closed" for t, n in self.stack if t not in OPTIONAL_END]

    def handle_starttag(self, tag, attrs):
        self.handle_startendtag(tag, attrs)
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            if a["id"] in self.ids:
                self.errors.append(f"id {a['id']!r} is used twice")
            self.ids.add(a["id"])
        if tag == "meta" and (a.get("name") or "").lower() == "robots":
            self.noindex = "noindex" in (a.get("content") or "").lower()
        self.links += [a[k] for k in ("href", "src") if a.get(k)]

    def handle_endtag(self, tag):
        while self.stack and self.stack[-1][0] != tag and self.stack[-1][0] in OPTIONAL_END:
            self.stack.pop()
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()
        elif tag not in VOID:
            self.errors.append(f"line {self.getpos()[0]}: </{tag}> does not match an open tag")


def resolve(path):
    """The file GitHub Pages serves for a path, or None."""
    p = ROOT / unquote(path).lstrip("/")
    for f in (p, p.with_name(p.name + ".html"), p / "index.html"):
        if f.is_file():
            return f
    return None


pages = {f: Page(f.read_text(encoding="utf-8")) for f in sorted(ROOT.rglob("*.html"))
         if not any(part.startswith(".") for part in f.relative_to(ROOT).parts)}
errors = [f"{f.relative_to(ROOT)}: {e}" for f, page in pages.items() for e in page.errors]
for f, page in pages.items():
    name = f.relative_to(ROOT).as_posix()
    if page.noindex and name != "404.html":
        errors.append(f"{name}: noindex page in a public repo; keep it in hollis-docs")
    for link in page.links:
        url = urlsplit(link[len(SITE):] or "/" if link.startswith(SITE) else link)
        if url.scheme or url.netloc:
            continue
        base = "" if url.path.startswith("/") else f.parent.relative_to(ROOT).as_posix() + "/"
        target = resolve(base + url.path) if url.path else f
        if target is None:
            errors.append(f"{name}: broken link {link}")
        elif url.fragment and target in pages and url.fragment not in pages[target].ids:
            errors.append(f"{name}: no id for {link}")

listed = {resolve(urlsplit(u).path) for u in re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text())}
want = {f for f, page in pages.items() if not page.noindex}
if listed != want:
    errors.append(f"sitemap.xml does not match the pages: {sorted(str(f) for f in listed ^ want)}")

print("\n".join(errors) or f"{len(pages)} pages ok")
sys.exit(bool(errors))
