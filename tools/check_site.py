"""Offline checks for htf.network. Run with Python 3."""
import json
import re
import shutil
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "public_html"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.urls = []
        self.alternates = {}
        self.meta = {}
        self.headings = 0
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h1":
            self.headings += 1
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            if key:
                self.meta[key] = attrs.get("content")
        if tag == "link" and attrs.get("rel") == "alternate":
            code = attrs["hreflang"]
            if code in self.alternates:
                raise ValueError(f"Duplicate language {code} in {self.path}")
            self.alternates[code] = attrs["href"]
        if tag == "img" and "srcset" in attrs:
            self.urls.extend(item.split()[0] for item in attrs["srcset"].split(","))
        if "id" in attrs:
            name = attrs["id"]
            if name in self.ids:
                raise ValueError(f"{self.path} contains a duplicate id: {name}")
            self.ids.add(name)
        for key in ("href", "src"):
            if key in attrs:
                self.urls.append(attrs[key])
        for key in ("aria-controls", "for"):
            if key in attrs:
                self.urls.extend("#" + item for item in attrs[key].split())


def check_link(source, url, pages, root):
    parts = urlsplit(url)
    if parts.scheme in ("https", "http"):
        return
    if parts.scheme or parts.netloc:
        raise ValueError(f"Unexpected URL in {source}: {url}")
    target = (source.parent / unquote(parts.path)).resolve() if parts.path else source
    target.relative_to(root)
    if target.is_dir():
        target = target / "index.html"
    if not target.is_file() or not target.stat().st_size:
        raise FileNotFoundError(f"{source} links to missing or empty file {url}")
    if target.suffix == ".html" and parts.fragment:
        if unquote(parts.fragment) not in pages[target].ids:
            raise ValueError(f"Unknown fragment in {source}: {url}")


def check_search(root, pages):
    """Check both languages, including assets referenced only in metadata."""
    from xml.etree import ElementTree

    base = "https://htf.network/"
    expected = {"en": base, "ru": base + "ru/", "x-default": base}
    sitemap = ElementTree.parse(root / "sitemap.xml")
    urls = sitemap.findall("{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
    if sorted(elem.text for elem in urls) != sorted(set(expected.values())):
        raise ValueError("Sitemap must list both canonical pages exactly once")
    robots = (root / "robots.txt").read_text(encoding="utf-8").splitlines()
    if "Sitemap: " + base + "sitemap.xml" not in robots or "Allow: /" not in robots:
        raise ValueError("Check robots.txt and its sitemap reference")
    titles = set()
    for path, page in pages.items():
        lang = "ru" if path.parent.name == "ru" else "en"
        url = expected[lang]
        source = path.read_text(encoding="utf-8")
        titles_found = re.findall(r"<title>([^<]+)</title>", source)
        if len(titles_found) != 1 or page.headings != 1 or titles_found[0] in titles:
            raise ValueError(f"{path} needs one distinct title and one h1")
        titles.add(titles_found[0])
        if page.alternates != expected or page.meta.get("og:url") != url:
            raise ValueError(f"Incorrect language or social links in {path}")
        image = f"preview-{lang}.jpg"
        if page.meta.get("og:image") != base + image or not (root / image).is_file():
            raise ValueError(f"Missing social preview for {path}")
        desc = page.meta.get("description")
        if not desc or desc != page.meta.get("og:description") or titles_found[0] != page.meta.get("og:title"):
            raise ValueError(f"Inconsistent title or description in {path}")
        data = re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S)
        if len(data) != 1:
            raise ValueError(f"Missing structured data in {path}")
        graph = {item["@type"]: item for item in json.loads(data[0])["@graph"]}
        site, current = graph["WebSite"], graph["WebPage"]
        if (site["url"] != base or current["isPartOf"]["@id"] != site["@id"]
                or current["url"] != url or current["inLanguage"] != lang
                or current["name"] != titles_found[0] or current["description"] != desc
                or current["primaryImageOfPage"]["url"] != base + image):
            raise ValueError(f"Incorrect structured data in {path}")


def main():
    pages = {file: Page(file) for file in WEB.rglob("*.html")}
    expected = {WEB / "index.html": "centres manifest rules appeal join history"}
    if set(pages) != {WEB / "index.html", WEB / "ru/index.html"}:
        raise ValueError("Expected the two published pages")
    expected.update({p.parent / "ru/index.html": ids for p, ids in expected.items()})
    for file, anchors in expected.items():
        lang = "ru" if file.parent.name == "ru" else "en"
        source = file.read_text(encoding="utf-8")
        if f'<html lang="{lang}">' not in source:
            raise ValueError(f"{file} has the wrong language")
        if lang == "en" and re.search("[А-Яа-яЁё]", re.sub('(?:title="Русский"|aria-label="RU — Русский")', '', source)):
            raise ValueError(f"{file} contains untranslated text")
        folder = "ru/" if lang == "ru" else ""
        switch = "../" if folder else "ru/"
        if f'<link rel="canonical" href="https://htf.network/{folder}">' not in source:
            raise ValueError(f"Incorrect canonical URL in {file}")
        partner = "https://hinp.org/" + folder
        if partner not in pages[file].urls:
            raise ValueError(f"Missing partner link in {file}")
        for link in pages[file].urls:
            url = urlsplit(link)
            if url.hostname == "hinp.org":
                if link.split("#")[0] != partner or (url.fragment and url.fragment not in "demo protocol origin docs pilot".split()):
                    raise ValueError(f"Incorrect partner link in {file}: {link}")
        if switch not in pages[file].urls:
            raise ValueError(f"{file} has no language switch")
        missing = set(anchors.split()) - pages[file].ids
        if missing:
            raise ValueError(f"{file} missing sections: {missing}")
    check_search(WEB, pages)
    for path, page in pages.items():
        for url in page.urls:
            check_link(path, url, pages, WEB)
        root = path.parent.parent if path.parent.name == "ru" else path.parent
        js = (root / "app.js").read_text(encoding="utf-8")
        for name in re.findall(r"(?:byId|bindGroup|display|checked)\('([^']+)'", js):
            check_link(path, "#" + name, pages, WEB)
    for css in WEB.rglob("*.css"):
        for url in re.findall(r"url\(([^)]+)\)", css.read_text(encoding="utf-8")):
            check_link(css, url.strip("\"' "), pages, WEB)
    readme = ROOT / "README.md"
    for url in re.findall(r"\]\(([^)]+)\)", readme.read_text(encoding="utf-8")):
        check_link(readme, url, pages, ROOT)
    for folder in (WEB, ROOT / "docs"):
        for pdf in folder.rglob("*.pdf"):
            data = pdf.read_bytes()
            if not data.startswith(b"%PDF-") or b"%%EOF" not in data[-1024:]:
                raise ValueError(f"Incomplete PDF: {pdf}")
        for doc in folder.rglob("*.docx"):
            with ZipFile(doc) as archive:
                if archive.testzip() or "word/document.xml" not in archive.namelist():
                    raise ValueError(f"Invalid DOCX: {doc}")
    print(f"OK: {len(pages)} pages, SEO, local links, navigation, fonts and documents")
    if shutil.which("node"):
        for file in WEB.rglob("*.js"):
            subprocess.run(["node", "--check", str(file)], check=True)
        print("OK: JavaScript syntax")
    else:
        print("Skipped JavaScript syntax check (Node.js unavailable)")


if __name__ == "__main__":
    main()
