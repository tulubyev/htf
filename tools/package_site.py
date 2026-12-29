"""Build the bilingual static release from an explicit list of public files."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

import check_site

ROOT = check_site.ROOT
DOMAIN = "htf.network"
FILES = (
    "HTF-Charter-EN.docx",
    "HTF-Charter-EN.pdf",
    "HTF-Charter-RU.docx",
    "HTF-Charter-RU.pdf",
    "HTF-Manifest-EN.docx",
    "HTF-Manifest-EN.pdf",
    "HTF-Manifest-RU.docx",
    "HTF-Manifest-RU.pdf",
    "HTF.png",
    "Inter-License.txt",
    "app.js",
    "htf-400.webp",
    "htf-800.webp",
    "icon.png",
    "index.html",
    "inter-400.woff",
    "inter-400.woff2",
    "inter-700.woff",
    "inter-700.woff2",
    "preview-en.jpg",
    "preview-ru.jpg",
    "robots.txt",
    "ru/index.html",
    "sitemap.xml",
    "style.css",
)


def main():
    check_site.main()
    dest = ROOT / "dist"
    dest.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=dest) as folder:
        path = Path(folder) / (DOMAIN + ".zip")
        with ZipFile(path, "w", ZIP_DEFLATED) as archive:
            for name in FILES:
                root = check_site.WEB
                src = root / name
                if src.is_symlink() or not src.is_file() or not src.stat().st_size:
                    raise ValueError(f"Missing or invalid asset: {name}")
                archive.write(src, name)
        with ZipFile(path) as archive:
            if archive.testzip():
                raise ValueError("Invalid archive")
            archive.extractall(path.parent / DOMAIN)
        site = path.parent / DOMAIN
        pages = {p: check_site.Page(p) for p in site.rglob("*.html")}
        check_site.check_search(site, pages)
        for page, data in pages.items():
            for link in data.urls:
                check_site.check_link(page, link, pages, site)
        path.replace(dest / path.name)
        print("OK:", dest / path.name)


if __name__ == "__main__":
    main()
