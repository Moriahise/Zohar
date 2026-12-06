"""Import the texts the Lehrhaus and the Rashash library use, once, into reader/lehrhaus/data/.

The website build never fetches anything; it reads only these files.

  python3 reader/lehrhaus/import_sources.py soncino [--file soncino.json]
      English of the Zohar, Soncino Press 1933 (Public Domain), from Sefaria's export bucket.
  python3 reader/lehrhaus/import_sources.py nahar-shalom --otzaria /path/to/otzaria-library
      Nahar Shalom (R. Shalom Sharabi, Salonika 1806), Hebrew, from the Otzaria library.
  python3 reader/lehrhaus/import_sources.py siddur --azara /path/to/azara
      Siddur HaRashash, the transcriptions of the azara project (data/rashash-text-*.json); no PDFs.
  python3 reader/lehrhaus/import_sources.py status
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import html
import json
import re
import subprocess
import sys
import urllib.request
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
SONCINO_URL = ("https://storage.googleapis.com/sefaria-export/json/Kabbalah/Zohar/Zohar/English/"
               "The%20Zohar%3B%20London%2C%20Soncino%20Press%2C%201933.json")
NAHAR_PATH = "OnYourWayToOtzaria/ספרים/קבלה/רבי שלום שרעבי/ספר נהר שלום.txt"
SIDDUR_VOLUMES = ["21376", "21375", "21519", "21520", "21521", "21518", "21721", "21722", "21723"]
HEBREW_DIGITS = {"א": 1, "ב": 2, "ג": 3, "ד": 4, "ה": 5, "ו": 6, "ז": 7, "ח": 8, "ט": 9, "י": 10, "כ": 20, "ל": 30,
                 "מ": 40, "נ": 50, "ס": 60, "ע": 70, "פ": 80, "צ": 90, "ק": 100}


def write_gz(name, value):
    DATA.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode()
    path = DATA / name
    path.parent.mkdir(parents=True, exist_ok=True)
    # mtime=0 keeps the file byte-identical when nothing changed.
    with open(path, "wb") as handle, gzip.GzipFile(fileobj=handle, mode="wb", mtime=0, filename="") as gz:
        gz.write(raw)
    return path


def read_gz(name):
    with gzip.open(DATA / name, "rt", encoding="utf-8") as handle:
        return json.load(handle)


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "")).strip("-")


# ------------------------------------------------------------------ Soncino
ALLOWED = {"i", "b", "small", "sup", "br", "em", "strong"}


def clean_html(text):
    """Keep only simple inline tags; everything else becomes text."""
    def tag(match):
        name = match.group(2).lower()
        if name not in ALLOWED:
            return ""
        if name == "br":
            return "<br>"
        return f"<{match.group(1)}{name}>"
    text = re.sub(r"<(/?)([a-zA-Z]+)[^>]*>", tag, text)
    return re.sub(r"<(?!/?(?:i|b|small|sup|br|em|strong)>)", "&lt;", text).strip()


def import_soncino(path=None):
    if path:
        raw = Path(path).read_bytes()
    else:
        with urllib.request.urlopen(SONCINO_URL, timeout=120) as response:
            raw = response.read()
    data = json.loads(raw)
    if data.get("license") != "Public Domain" or "Soncino" not in data.get("versionTitle", ""):
        raise ValueError("Unexpected Soncino version or license")
    sections = []
    for name, chapters in data["text"].items():
        if not isinstance(chapters, list):
            continue    # Addenda: a nested structure without a paragraph numbering of its own
        rows = [[clean_html(p) if isinstance(p, str) else "" for p in chapter] for chapter in chapters]
        if not any(any(row) for row in rows):
            continue
        record = {"section": name, "slug": slug(name), "chapters": rows,
                  "version": data["versionTitle"], "license": data["license"], "source": "Sefaria export · Zohar · English"}
        write_gz(f"soncino/{record['slug']}.json.gz", record)
        sections.append({"section": name, "slug": record["slug"], "paragraphs": sum(len(r) for r in rows),
                         "translated": sum(1 for r in rows for p in r if p)})
    index = {"version": data["versionTitle"], "license": data["license"], "url": "https://www.sefaria.org/Zohar",
             "sha256": hashlib.sha256(raw).hexdigest(), "fetched": date.today().isoformat(), "sections": sections}
    (DATA / "soncino" / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return index


# ------------------------------------------------------------------ Nahar Shalom
def hebrew_number(word):
    return sum(HEBREW_DIGITS.get(ch, 0) for ch in word.replace("״", "").replace('"', ""))


def import_nahar_shalom(otzaria):
    otzaria = Path(otzaria)
    path = otzaria / NAHAR_PATH
    raw = path.read_bytes()
    text = raw.decode("utf-8")
    commit = ""
    try:
        commit = subprocess.run(["git", "-C", str(otzaria), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        pass
    parts = re.split(r"^<h2>(.*?)</h2>\s*$", text, flags=re.M)
    sections = []
    for k in range(1, len(parts), 2):
        title = parts[k].strip()
        match = re.search(r"דף\s+(\S+)\s+עמוד\s+([אב])", title)
        if not match:
            raise ValueError(f"Unexpected heading: {title}")
        daf, amud = hebrew_number(match.group(1)), "a" if match.group(2) == "א" else "b"
        sid = f"{daf}{amud}"
        paras = [re.sub(r"\s+", " ", p).strip() for p in parts[k + 1].split("\n")]
        paras = [p for p in paras if p and not p.startswith("<h")]
        sections.append({"id": sid, "daf": daf, "amud": amud, "he_title": title,
                         "part": "rechovot" if "רחובות הנהר" in title else "nahar",
                         "paras": [{"id": f"{sid}-{n}", "he": p} for n, p in enumerate(paras, 1)]})
    ids = [s["id"] for s in sections]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate daf/amud in Nahar Shalom")
    record = {"schema": 1, "title": {"en": "Nahar Shalom", "he": "נהר שלום"},
              "author": {"en": "Rabbi Shalom Mizrahi Sharabi (the Rashash), 1720–1777", "he": "רבי שלום מזרחי שרעבי (הרש״ש), תפ״ף–תקל״ז"},
              "edition": {"en": "First printed Salonika 1806; public-domain work. Digital Hebrew text from the Otzaria library (collection “On Your Way”).",
                          "he": "נדפס לראשונה בשאלוניקי תקס״ו; יצירה בנחלת הכלל. הטקסט הדיגיטלי מספריית אוצריא (אוסף „בדרך“)."},
              "source": {"repository": "https://github.com/Sivan22/otzaria-library", "commit": commit, "path": NAHAR_PATH,
                         "sha256": hashlib.sha256(raw).hexdigest(), "imported": date.today().isoformat()},
              "note": {"en": "Bracketed numbers such as (צ״ה ע״ב) are the page marks of the printed edition carried in the digital text.",
                       "he": "מספרים בסוגריים כגון (צ״ה ע״ב) הם סימני העמודים של הדפוס שבטקסט הדיגיטלי."},
              "sections": sections}
    write_gz("nahar-shalom.json.gz", record)
    return {"sections": len(sections), "paragraphs": sum(len(s["paras"]) for s in sections), "words": len(text.split())}


# ------------------------------------------------------------------ Siddur HaRashash
SPAN = re.compile(r'<span class="rashash-(shem|unclear)"[^>]*>(.*?)</span>', re.S)


def marked(block):
    """Text with divine-name spans as ⟨…⟩ and unclear readings as ⟦?⟧; nothing else from the HTML."""
    source = block.get("html")
    if not source:
        return block.get("text", "")
    def repl(match):
        inner = html.unescape(re.sub(r"<[^>]+>", "", match.group(2)))
        return f"⟨{inner}⟩" if match.group(1) == "shem" else "⟦?⟧"
    out = SPAN.sub(repl, source)
    out = html.unescape(re.sub(r"<[^>]+>", "", out))
    plain = re.sub(r"[⟨⟩]", "", out).replace("⟦?⟧", "[?]")
    if re.sub(r"\s+", "", plain) != re.sub(r"\s+", "", block.get("text", "")):
        return block.get("text", "")      # never trust a conversion that changes the letters
    return out


def short_id(volume, block_id):
    return block_id[len(f"HB{volume}-"):] if block_id.startswith(f"HB{volume}-") else block_id


def import_siddur(azara):
    azara = Path(azara)
    catalogue = json.loads((azara / "data/rashash.json").read_text(encoding="utf-8"))
    documents = {d["id"]: d for d in catalogue["documents"]}
    volumes, totals = [], {"pages": 0, "blocks": 0, "words": 0}
    for vid in SIDDUR_VOLUMES:
        path = azara / f"data/rashash-text-{vid}.json"
        raw = path.read_bytes()
        data = json.loads(raw)
        pages = []
        for page in data["pages"]:
            blocks = []
            for block in page["blocks"]:
                if block["kind"] == "table":
                    rows = [{"i": short_id(vid, r["id"]), "t": marked(r)} for r in block.get("rows", [])]
                    blocks.append({"k": "t", "rows": rows})
                    totals["words"] += sum(len(r["t"].split()) for r in rows)
                else:
                    blocks.append({"i": short_id(vid, block["id"]), "k": "h" if block["kind"] == "heading" else "p", "t": marked(block)})
                    totals["words"] += len(blocks[-1]["t"].split())
            unclear = sum(f.get("occurrences", 0) for f in page.get("flags") or [] if isinstance(f, dict))
            pages.append({"pdf": page["pdfPage"], "folio": page.get("folio") or "", "unclear": unclear, "blocks": blocks})
            totals["blocks"] += len(blocks)
        totals["pages"] += len(pages)
        doc = documents.get(vid, {})
        volumes.append({"id": vid, "part": data.get("part"), "title": data.get("title", ""), "doc_title": doc.get("title", ""),
                        "status": data.get("status", ""), "edition_note": data.get("editionNote") or "",
                        "source": doc.get("source", f"https://hebrewbooks.org/{vid}"), "topics": doc.get("topics", []),
                        "sha256": hashlib.sha256(raw).hexdigest(), "pages": pages})
    record = {"schema": 1, "title": {"en": "Siddur HaRashash", "he": "סידור הרש״ש"},
              "author": {"en": "Kavanot of Rabbi Shalom Mizrahi Sharabi (the Rashash)", "he": "כוונות רבי שלום מזרחי שרעבי (הרש״ש)"},
              "edition": {"en": "Transcriptions of the azara project from the HebrewBooks scans (working editions with added niqqud, to be checked).",
                          "he": "תעתיקי פרויקט עזרה מסריקות HebrewBooks (נוסחי עבודה עם ניקוד שנוסף, טעונים בדיקה)."},
              "reader": "https://moriahise.github.io/azara/", "imported": date.today().isoformat(), "volumes": volumes}
    write_gz("siddur-harashash.json.gz", record)
    return totals


def status():
    out = {}
    for name in ("nahar-shalom.json.gz", "siddur-harashash.json.gz"):
        path = DATA / name
        out[name] = path.stat().st_size if path.exists() else None
    index = DATA / "soncino" / "index.json"
    out["soncino"] = len(json.loads(index.read_text())["sections"]) if index.exists() else None
    return out


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("soncino"); s.add_argument("--file")
    n = sub.add_parser("nahar-shalom"); n.add_argument("--otzaria", required=True)
    d = sub.add_parser("siddur"); d.add_argument("--azara", required=True)
    sub.add_parser("status")
    args = parser.parse_args(argv)
    if args.cmd == "soncino":
        result = import_soncino(args.file)
        result = {"sections": len(result["sections"]), "translated": sum(s["translated"] for s in result["sections"])}
    elif args.cmd == "nahar-shalom":
        result = import_nahar_shalom(args.otzaria)
    elif args.cmd == "siddur":
        result = import_siddur(args.azara)
    else:
        result = status()
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())
