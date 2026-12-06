"""Lehrhaus build step: the Rashash library pages, the Rashash panel tab and guided learning on lesson pages.

Called from reader/parashah_panel.py when config.json has "learn": true. Writes only into the
deployment copy (_site); reads reader/lehrhaus/ and the lesson pages. No network access.

  _site/rashash/                         overview
  _site/rashash/nahar-shalom/<daf>/      Nahar Shalom, one page per daf, abbreviations explained on hover/tap
  _site/rashash/siddur/<volume>/         Siddur HaRashash, one page per volume
  _site/rashash/glossary/                concepts and abbreviations, linked both ways
  _site/lehrhaus/<edition>.json.gz       data for the guided learning of one lesson
"""
from __future__ import annotations

import gzip
import hashlib
import html
import json
import re
import shutil
from functools import lru_cache
from pathlib import Path

from reader.lehrhaus import concepts as C
from reader.lehrhaus import translations as TR

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
ASSETS = HERE / "assets"
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' ; "
       "font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'")
LESHEM = ("21519", "L0034")          # "Before anything one says:" Leshem Yichud, Siddur HaRashash part III
NS_LINKS, SIDDUR_LINKS = 8, 6


def esc(text):
    return html.escape(text or "", quote=False)


def attr(text):
    return html.escape(text or "", quote=True)


def bi(en, he, tag="span", cls=""):
    c = f"{cls} " if cls else ""
    return (f'<{tag} class="{c}l-en" lang="en" dir="ltr">{esc(en)}</{tag}>'
            f'<{tag} class="{c}l-he" lang="he" dir="rtl">{esc(he)}</{tag}>')


def read_gz(name):
    with gzip.open(DATA / name, "rt", encoding="utf-8") as handle:
        return json.load(handle)


def write_gz(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode()
    with open(path, "wb") as handle, gzip.GzipFile(fileobj=handle, mode="wb", mtime=0, filename="") as gz:
        gz.write(raw)


# ------------------------------------------------------------------ Hebrew markup
FOLIO = re.compile(r'\((?:[א-ת]{1,3}["״]?[א-ת]?\s+ע["״][אב]|דף\s+[א-ת"״]+[^)]{0,12})\)')


def abbr_markup(text):
    """Escaped Hebrew text with Rashash abbreviations explained (CSS tooltip, no script needed)."""
    out, last = [], 0
    for match in C.TOKEN.finditer(text):
        found = C.find_abbreviation(match.group(0))
        if not found:
            continue
        _, base, (en, he) = found
        out.append(esc(text[last:match.start()]))
        out.append(f'<abbr class="rs-abbr" tabindex="0" data-en="{attr(en)}" data-he="{attr(he)}">{esc(match.group(0))}</abbr>')
        last = match.end()
    out.append(esc(text[last:]))
    return "".join(out)


def hebrew_html(text, *, abbr=True):
    """Hebrew of Nahar Shalom or the Siddur: names, unclear readings, page marks, abbreviations."""
    pieces = re.split(r"(⟨[^⟩]*⟩|⟦\?⟧|" + FOLIO.pattern + ")", text)
    out = []
    for piece in pieces:
        if not piece:
            continue
        if piece.startswith("⟨"):
            out.append(f'<span class="rs-shem">{esc(piece[1:-1])}</span>')
        elif piece == "⟦?⟧":
            out.append('<span class="rs-unclear" title="Unclear reading in the transcription · קריאה לא ודאית">[?]</span>')
        elif FOLIO.fullmatch(piece):
            out.append(f'<span class="ns-folio">{esc(piece)}</span>')
        else:
            out.append(abbr_markup(piece) if abbr else esc(piece))
    return "".join(out)


def plain(text):
    return re.sub(r"⟨([^⟩]*)⟩", r"\1", text).replace("⟦?⟧", "[?]")


# ------------------------------------------------------------------ the library and its index
class Library:
    def __init__(self):
        self.glossary = C.glossary()
        self.concepts = {c["id"]: c for c in self.glossary["concepts"]}
        self.ns = read_gz("nahar-shalom.json.gz")
        self.siddur = read_gz("siddur-harashash.json.gz")
        self.ns_en = TR.visible("nahar-shalom")
        self.siddur_en = TR.visible("siddur")
        self.ns_para = {}
        ns_items = []
        for section in self.ns["sections"]:
            for p in section["paras"]:
                self.ns_para[p["id"]] = (section, p)
                ns_items.append((p["id"], p["he"], C.counts(p["he"]), section["id"]))
        self.ns_counts = {pid: c for pid, _, c, _ in ns_items}
        self.ns_idf = C.idf_of([c for _, _, c, _ in ns_items])
        self.blocks = {}
        siddur_items = []
        for volume in self.siddur["volumes"]:
            heading = ""
            for page in volume["pages"]:
                for block in page["blocks"]:
                    if block["k"] == "h":
                        heading = block["t"]
                    if block["k"] == "t":
                        continue
                    key = f'{volume["id"]}:{block["i"]}'
                    self.blocks[key] = {"vol": volume["id"], "pdf": page["pdf"], "folio": page["folio"], "id": block["i"],
                                        "k": block["k"], "t": block["t"], "heading": heading}
                    n = len(block["t"].split())
                    if block["k"] == "p" and 10 <= n <= 160:
                        siddur_items.append((key, block["t"], C.counts(block["t"] + " " + heading), volume["id"]))
        self.ns_top = {cid: C.top_places(ns_items, cid, NS_LINKS) for cid in self.concepts}
        self.siddur_top = {cid: C.top_places(siddur_items, cid, SIDDUR_LINKS, per_group=2) for cid in self.concepts}
        self.zohar_top = {}      # concept -> [(edition, ref, score)] filled from the lessons

    def ns_ref(self, pid):
        section, _ = self.ns_para[pid]
        n = pid.split("-")[1]
        return (f"Nahar Shalom {section['daf']}{section['amud']}:{n}",
                f"נהר שלום {gem(section['daf'])} {'ע״א' if section['amud'] == 'a' else 'ע״ב'}, {gem(int(n))}")

    def ns_url(self, pid, depth):
        section, _ = self.ns_para[pid]
        return f"{'../' * depth}rashash/nahar-shalom/{section['daf']}/#ns-{pid}"

    def block_url(self, key, depth):
        vol, bid = key.split(":")
        return f"{'../' * depth}rashash/siddur/{vol}/#b-{bid}"

    def volume(self, vid):
        return next(v for v in self.siddur["volumes"] if v["id"] == vid)


HEBREW_DIGITS = [(400, "ת"), (300, "ש"), (200, "ר"), (100, "ק"), (90, "צ"), (80, "פ"), (70, "ע"), (60, "ס"), (50, "נ"),
                 (40, "מ"), (30, "ל"), (20, "כ"), (10, "י"), (9, "ט"), (8, "ח"), (7, "ז"), (6, "ו"), (5, "ה"), (4, "ד"),
                 (3, "ג"), (2, "ב"), (1, "א")]


def gem(n):
    out = ""
    while n:
        if n in (15, 16):
            return out + ("טו" if n == 15 else "טז")
        value, letter = next((v, l) for v, l in HEBREW_DIGITS if v <= n)
        out, n = out + letter, n - value
    return out


@lru_cache(maxsize=1)
def library():
    return Library()


# ------------------------------------------------------------------ reading the lesson pages
SEGMENT = re.compile(r'<p class="original-segment" id="[^"]*" data-source-ref="Zohar, ([^"]+?) (\d+):(\d+)">.*?'
                     r'<span lang="arc" dir="rtl">(.*?)</span></p>', re.S)


def lesson_segments(page_html):
    return [(section, int(c), int(n), re.sub(r"<[^>]+>", "", text)) for section, c, n, text in SEGMENT.findall(page_html)]


LESSONS = {}         # edition id -> analysis, filled by prepare()


def prepare(site, catalogue_editions):
    """Read every lesson once: the concepts of each Zohar paragraph; collect the best Zohar places per concept."""
    lib = library()
    site = Path(site)
    LESSONS.clear()
    lib.zohar_top = {}
    per_lesson = []
    for edition in catalogue_editions:
        page = site / "shiur" / edition["id"] / "index.html"
        if not page.exists():
            continue
        segments = lesson_segments(page.read_text(encoding="utf-8"))
        if not segments:
            continue
        per_lesson.append((edition, segments, [C.counts(text) for *_, text in segments]))
    idf = C.idf_of([c for _, _, counts in per_lesson for c in counts])
    for edition, segments, counts in per_lesson:
        refs = {}
        for (section, c, n, text), found in zip(segments, counts):
            top = C.ranked(found, idf, 3, floor=0.4)
            if top:
                refs[f"{c}:{n}"] = top
            for cid in top[:1]:
                score = found[cid] * idf.get(cid, 1) / (C.words(text) ** 0.5)
                lib.zohar_top.setdefault(cid, []).append((score, edition["id"], section, c, n))
        LESSONS[edition["id"]] = {"edition": edition, "section": segments[0][0], "refs": refs,
                                  "concepts": sorted({cid for top in refs.values() for cid in top})}
    for cid in lib.zohar_top:
        lib.zohar_top[cid] = sorted(lib.zohar_top[cid], reverse=True)[:4]
    return LESSONS


def zohar_links(cid, depth):
    out = []
    for _, edition, section, c, n in library().zohar_top.get(cid, []):
        out.append(f'<a href="{"../" * depth}shiur/{edition}/#original-{slug(section)}-{c}-{n}">{esc(f"Zohar, {section} {c}:{n}")}</a>')
    return out


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower().replace("'", "")).strip("-")


# ------------------------------------------------------------------ static pages
def page(title_en, title_he, body, depth, *, eyebrow=("Rashash library", "ספריית הרש״ש"), nav=""):
    up = "../" * depth
    return (f'<!doctype html>\n<html lang="en" dir="ltr" class="no-js" data-mode="en"><head>\n<meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width, initial-scale=1"><title>{esc(title_en)} · Zohar</title>'
            f'<meta name="theme-color" content="#152d39"><meta name="color-scheme" content="light">'
            f'<meta http-equiv="Content-Security-Policy" content="{CSP}">'
            f'<link rel="icon" href="{up}assets/mark.svg" type="image/svg+xml"><link rel="stylesheet" href="{up}assets/site.css">'
            f'<link rel="stylesheet" href="{up}assets/rashash.css"><script defer src="{up}assets/site.js"></script></head><body class="rs-standalone">'
            f'<a class="skip" href="#main">{bi("Skip to content", "דילוג לתוכן")}</a>'
            f'<header class="site-header"><a class="wordmark" href="{up}"><span class="brand-mark" aria-hidden="true">ז</span><span>ZOHAR<small lang="he" dir="rtl">זוהר</small></span></a>'
            f'<nav aria-label="Rashash library"><a href="{up}rashash/">{bi("Rashash library", "ספריית הרש״ש")}</a>'
            f'<a href="{up}rashash/nahar-shalom/">{bi("Nahar Shalom", "נהר שלום")}</a><a href="{up}rashash/siddur/">{bi("Siddur HaRashash", "סידור הרש״ש")}</a>'
            f'<a href="{up}rashash/glossary/">{bi("Glossary", "מילון מושגים")}</a></nav>'
            f'<div class="language-controls" role="group" aria-label="Reading language"><button data-mode-set="en" aria-pressed="true">EN</button>'
            f'<button data-mode-set="he" aria-pressed="false" lang="he">עב</button><button data-mode-set="parallel" aria-pressed="false">EN | עב</button></div></header>'
            f'<main id="main" class="rs-page"><p class="eyebrow">{bi(*eyebrow)}</p><h1>{bi(title_en, title_he)}</h1>{nav}{body}</main>'
            f'<footer class="site-footer"><div class="footer-brand">ZOHAR <span lang="he">זוהר</span></div>'
            f'<p>{bi("The Zohar alongside the weekly parashah.", "הזוהר לצד פרשת השבוע.")}</p></footer></body></html>\n')


def english_block(en_status, *, note_en="", note_he=""):
    if en_status:
        en, status = en_status
        mark = "" if status == "approved" else '<span class="rs-draft-mark">Draft · not yet approved</span> '
        return f'<p class="rs-en l-en" lang="en" dir="ltr">{mark}{esc(en)}</p>'
    if note_en:
        return f'<p class="rs-pending l-en" lang="en" dir="ltr">{esc(note_en)}</p>'
    return ""


PENDING_EN = "English translation in preparation: it is added paragraph by paragraph. Meanwhile hover over or tap an abbreviation for its meaning, and see the glossary."


def translation_credit(work):
    standing = TR.approval(work)
    approved = f", approved for publication by {standing['by']} ({standing['on']})" if standing else ""
    return f"English: AI-assisted translation (Claude, Anthropic){approved}. Square brackets mark words added for sense."


def concept_chips(cids, depth):
    lib = library()
    return "".join(f'<a class="rs-chip" href="{"../" * depth}rashash/glossary/#c-{cid}">{bi(lib.concepts[cid]["en"], lib.concepts[cid]["he"])}</a>' for cid in cids)


def nahar_shalom_pages(site):
    lib = library()
    root = Path(site) / "rashash" / "nahar-shalom"
    dapim = {}
    for section in lib.ns["sections"]:
        dapim.setdefault(section["daf"], []).append(section)
    listing = []
    for daf, sections in sorted(dapim.items()):
        body = []
        prev_daf = max((d for d in dapim if d < daf), default=None)
        next_daf = min((d for d in dapim if d > daf), default=None)
        pager = ('<nav class="rs-pager">'
                 + (f'<a href="../{prev_daf}/">{bi(f"← Daf {prev_daf}", f"דף {gem(prev_daf)} →")}</a>' if prev_daf else "<span></span>")
                 + '<a href="../">' + bi("All dapim", "כל הדפים") + "</a>"
                 + (f'<a href="../{next_daf}/">{bi(f"Daf {next_daf} →", f"← דף {gem(next_daf)}")}</a>' if next_daf else "<span></span>") + "</nav>")
        pending_shown = False
        for section in sections:
            amud_he = "עמוד א" if section["amud"] == "a" else "עמוד ב"
            body.append(f'<section class="ns-amud" id="{section["id"]}"><h2>{bi(f"Daf {daf}{section["amud"]}", f"דף {gem(daf)} {amud_he}")}'
                        + (f' <small>{bi("Rechovot HaNahar · introduction", "הקדמת רחובות הנהר")}</small>' if section["part"] == "rechovot" else "") + "</h2>")
            for p in section["paras"]:
                pid = p["id"]
                top = C.ranked(lib.ns_counts[pid], lib.ns_idf, 3, floor=0.6)
                en = lib.ns_en.get(pid)
                note = ""
                if not en and not pending_shown:
                    note, pending_shown = PENDING_EN, True
                zohar = zohar_links(top[0], 3) if top else []
                body.append(f'<div class="ns-p" id="ns-{pid}"><a class="ns-no" href="#ns-{pid}">{esc(pid.split("-")[1])}</a><div class="ns-t">'
                            f'<p class="ns-he" lang="he" dir="rtl">{hebrew_html(p["he"])}</p>{english_block(en, note_en=note)}'
                            + (f'<p class="rs-links">{concept_chips(top, 3)}' + (f' <span class="rs-zohar">{bi("Read with the Zohar:", "לעיון עם הזוהר:")} {" · ".join(zohar[:2])}</span>' if zohar else "") + "</p>" if top else "")
                            + "</div></div>")
            body.append("</section>")
        if any(p["id"] in lib.ns_en for s in sections for p in s["paras"]):
            body.append(f'<p class="rs-source l-en" lang="en" dir="ltr">{esc(translation_credit("nahar-shalom"))}</p>')
        out = root / str(daf)
        out.mkdir(parents=True, exist_ok=True)
        title = (f"Nahar Shalom · Daf {daf}", f"נהר שלום · דף {gem(daf)}")
        (out / "index.html").write_text(page(*title, pager + "".join(body) + pager, 3, eyebrow=("Nahar Shalom · Rashash", "נהר שלום · הרש״ש")), encoding="utf-8")
        done = sum(1 for s in sections for p in s["paras"] if p["id"] in lib.ns_en)
        listing.append(f'<li><a href="{daf}/">{bi(f"Daf {daf}", f"דף {gem(daf)}")}</a>'
                       + (f' <small>{bi("Rechovot HaNahar", "רחובות הנהר")}</small>' if sections[0]["part"] == "rechovot" else "")
                       + (f' <span class="rs-count">{bi(f"English {done}", f"אנגלית {done}")}</span>' if done else "") + "</li>")
    ns = lib.ns
    intro = (f'<p>{bi(ns["author"]["en"] + ". " + ns["edition"]["en"], ns["author"]["he"] + ". " + ns["edition"]["he"])}</p>'
             f'<p>{bi(ns["note"]["en"], ns["note"]["he"])}</p>'
             f'<p>{bi("The Hebrew is complete. Abbreviations are explained when you point at them or tap them. The English translation is added pass by pass.", "הטקסט העברי שלם. ראשי התיבות מתבארים בהצבעה או בנגיעה. התרגום האנגלי מתווסף שלב אחר שלב.")}</p>'
             f'<p class="rs-source">Source: <a href="{attr(ns["source"]["repository"])}" rel="noopener" target="_blank">Otzaria library</a> · commit {esc(ns["source"]["commit"][:10])} · sha256 {esc(ns["source"]["sha256"][:16])}…</p>')
    (root / "index.html").write_text(page("Nahar Shalom", "נהר שלום", intro + f'<ol class="rs-list">{"".join(listing)}</ol>', 2,
                                          eyebrow=("Rashash library", "ספריית הרש״ש")), encoding="utf-8")
    return len(dapim)


def block_html(block, en=None):
    bid = block.get("i", "")
    if block["k"] == "t":
        rows = "".join(f'<tr id="b-{attr(r["i"])}"><td lang="he" dir="rtl">{hebrew_html(r["t"])}</td></tr>' for r in block["rows"])
        return f'<table class="rs-table">{rows}</table>'
    tag, cls = ("h3", "rs-h") if block["k"] == "h" else ("p", "rs-p")
    return (f'<{tag} class="{cls}" id="b-{attr(bid)}" lang="he" dir="rtl">{hebrew_html(block["t"])}</{tag}>'
            + (english_block(en) if en else ""))


def siddur_pages(site):
    lib = library()
    root = Path(site) / "rashash" / "siddur"
    cards = []
    for volume in lib.siddur["volumes"]:
        vid = volume["id"]
        toc, body = [], []
        for page_ in volume["pages"]:
            unclear = (f' <span class="rs-unclear-count">{bi(f"{page_["unclear"]} unclear readings", f"{page_["unclear"]} קריאות לא ודאיות")}</span>'
                       if page_["unclear"] else "")
            body.append(f'<section class="rs-sheet" id="pdf-{page_["pdf"]}"><p class="rs-pdf"><a href="#pdf-{page_["pdf"]}">PDF {page_["pdf"]}</a>'
                        + (f' · <span lang="he" dir="rtl">{esc(page_["folio"])}</span>' if page_["folio"] else "")
                        + f' · <a href="{attr(volume["source"])}" rel="noopener" target="_blank">{bi("scan", "סריקה")} ↗</a>{unclear}</p>')
            for block in page_["blocks"]:
                body.append(block_html(block, lib.siddur_en.get(f'{vid}:{block.get("i", "")}')))
                if block["k"] == "h" and len(toc) < 400:
                    toc.append(f'<li><a href="#b-{attr(block["i"])}" lang="he" dir="rtl">{esc(plain(block["t"]).strip("■ "))}</a></li>')
            body.append("</section>")
        head = (f'<p class="rs-status">{bi("Working edition: " + volume["status"], "נוסח עבודה: " + volume["status"])}</p>'
                + (f'<p class="rs-note" lang="de">{esc(volume["edition_note"])}</p>' if volume["edition_note"] else "")
                + f'<p>{bi("Divine names of the kavanot are marked; they are meditated, not spoken. [?] marks a reading still to be checked against the scan.", "שמות הכוונות מסומנים; מכוונים אותם במחשבה ואין אומרים אותם. [?] מסמן קריאה שעוד יש לבדוק מול הסריקה.")}</p>'
                + (f'<details class="rs-toc"><summary>{bi("Contents", "תוכן")}</summary><ol>{"".join(toc)}</ol></details>' if toc else ""))
        out = root / vid
        out.mkdir(parents=True, exist_ok=True)
        title_en = f"Siddur HaRashash · part {volume['part']} · {vid}"
        (out / "index.html").write_text(page(title_en, f"סידור הרש״ש · חלק {gem(volume['part'] or 0)} · {vid}",
                                             head + "".join(body), 3, eyebrow=("Siddur HaRashash", "סידור הרש״ש")), encoding="utf-8")
        cards.append(f'<li><a href="{vid}/">{bi(volume["doc_title"] or volume["title"], volume["doc_title"] or volume["title"])}</a>'
                     f' <small>HB{vid} · {len(volume["pages"])} PDF · <span lang="de">{esc(volume["title"])}</span></small></li>')
    sid = lib.siddur
    intro = (f'<p>{bi(sid["author"]["en"] + ". " + sid["edition"]["en"], sid["author"]["he"] + ". " + sid["edition"]["he"])}</p>'
             f'<p>{bi("The full reader with scans and audio is the azara website.", "הקורא המלא עם הסריקות וההקלטות נמצא באתר עזרה.")} '
             f'<a href="{attr(sid["reader"])}" rel="noopener" target="_blank">azara ↗</a></p>'
             f'<p>{bi("Parts III appear in two transcriptions of two scans (HB21519 and HB21520); both are kept.", "לחלק ג שני תעתיקים משתי סריקות (HB21519 ו־HB21520); שניהם נשמרים.")}</p>')
    (root / "index.html").write_text(page("Siddur HaRashash", "סידור הרש״ש", intro + f'<ol class="rs-list">{"".join(cards)}</ol>', 2), encoding="utf-8")
    return len(cards)


def glossary_page(site):
    lib = library()
    items = []
    for cid, c in lib.concepts.items():
        ns = "".join(f'<li><a href="{lib.ns_url(pid, 2)}">{bi(*lib.ns_ref(pid))}</a></li>' for pid in lib.ns_top.get(cid, [])[:5])
        sd = "".join(f'<li><a href="{lib.block_url(key, 2)}" lang="he" dir="rtl">{esc(plain(lib.blocks[key]["heading"] or lib.blocks[key]["t"])[:70].strip("■ "))}</a>'
                     f' <small>HB{lib.blocks[key]["vol"]} · PDF {lib.blocks[key]["pdf"]}</small></li>' for key in lib.siddur_top.get(cid, [])[:4])
        zo = "".join(f"<li>{link}</li>" for link in zohar_links(cid, 2))
        items.append(f'<section class="rs-concept" id="c-{cid}"><h2>{bi(c["en"], c["he"])}</h2>'
                     f'<p>{bi(c["def_en"], c["def_he"])}</p>'
                     f'<div class="rs-cols">'
                     + (f'<div><h3>{bi("In the Zohar lessons", "בשיעורי הזוהר")}</h3><ul>{zo}</ul></div>' if zo else "")
                     + (f'<div><h3>{bi("In Nahar Shalom", "בנהר שלום")}</h3><ul>{ns}</ul></div>' if ns else "")
                     + (f'<div><h3>{bi("In the Siddur HaRashash", "בסידור הרש״ש")}</h3><ul>{sd}</ul></div>' if sd else "")
                     + "</div></section>")
    abbr = "".join(f'<tr><td lang="he" dir="rtl">{esc(k.replace(chr(34), "״"))}</td><td lang="he" dir="rtl">{esc(he)}</td><td lang="en">{esc(en)}</td></tr>'
                   for k, (en, he) in sorted(lib.glossary["abbreviations"].items()))
    about = lib.glossary["about"]
    nav = '<nav class="rs-index">' + "".join(f'<a href="#c-{cid}">{bi(c["en"], c["he"])}</a>' for cid, c in lib.concepts.items()) + '<a href="#abbreviations">' + bi("Abbreviations", "ראשי תיבות") + "</a></nav>"
    body = (f'<p>{bi(about["en"], about["he"])}</p>' + nav + "".join(items)
            + f'<section id="abbreviations"><h2>{bi("Abbreviations of the Rashash", "ראשי התיבות של הרש״ש")}</h2>'
              f'<p>{bi("Prefixed letters (ד, ו, ב, ל, ה, מ, כ, ש) are read through: דזו״ן = of Ze'ir Anpin and Nukva.", "אותיות השימוש (ד, ו, ב, ל, ה, מ, כ, ש) נקראות כרגיל: דזו״ן = של זעיר אנפין ונוקביה.")}</p>'
              f'<table class="rs-abbr-table"><thead><tr><th>{bi("Abbreviation", "ר״ת")}</th><th>{bi("Hebrew", "פירוש")}</th><th>{bi("English", "אנגלית")}</th></tr></thead><tbody>{abbr}</tbody></table></section>')
    out = Path(site) / "rashash" / "glossary"
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page("Glossary of Lurianic Kabbalah", "מילון מושגי קבלת האר״י", body, 2), encoding="utf-8")


def overview_page(site):
    lib = library()
    status = TR.status()
    ns = status["nahar-shalom"]
    body = (f'<p>{bi("Rabbi Shalom Mizrahi Sharabi (the Rashash, Yemen and Jerusalem, 1720–1777) gave the teaching of the Ari its form for prayer: Nahar Shalom explains the system, the Siddur sets it into every word of the prayers. Here both are joined to the weekly Zohar by their concepts.", "רבי שלום מזרחי שרעבי (הרש״ש, תימן וירושלים, תפ״ף–תקל״ז) נתן לתורת האר״י את צורתה בתפילה: נהר שלום מבאר את השיטה, והסידור מעמיד אותה בכל תיבה מן התפילה. כאן שניהם מחוברים לזוהר השבועי לפי מושגיהם.")}</p>'
            f'<ul class="rs-cards"><li><a href="nahar-shalom/">{bi("Nahar Shalom", "נהר שלום")}</a> <small>{bi(f"{len(lib.ns_para)} paragraphs · in English: {ns['approved']}", f"{len(lib.ns_para)} פסקאות · באנגלית: {ns['approved']}")}</small></li>'
            f'<li><a href="siddur/">{bi("Siddur HaRashash", "סידור הרש״ש")}</a> <small>{bi(f"{len(lib.siddur['volumes'])} volumes", f"{len(lib.siddur['volumes'])} כרכים")}</small></li>'
            f'<li><a href="glossary/">{bi("Glossary and abbreviations", "מילון מושגים וראשי תיבות")}</a> <small>{bi(f"{len(lib.concepts)} concepts · {len(lib.glossary['abbreviations'])} abbreviations", f"{len(lib.concepts)} מושגים · {len(lib.glossary['abbreviations'])} ראשי תיבות")}</small></li></ul>'
            f'<p>{bi("English: the translation of Nahar Shalom and the Siddur is published pass by pass. " + translation_credit("nahar-shalom"), "אנגלית: תרגום נהר שלום והסידור מתפרסם שלב אחר שלב, בסיוע בינה מלאכותית ובאישור העורך.")}</p>')
    out = Path(site) / "rashash"
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page("The Rashash library", "ספריית הרש״ש", body, 1), encoding="utf-8")


# ------------------------------------------------------------------ the panel tab
def rashash_pane(record, bi_panel):
    """Panel tab for one Parashah (pages at depth 2: /parashah/<slug>/ and /shiur/<id>/)."""
    lib = library()
    lessons = [x for x in LESSONS.values() if slug(x["section"]) == slug(record_section(record))]
    found = {}
    for lesson in lessons:
        for top in lesson["refs"].values():
            for cid in top[:1]:
                found[cid] = found.get(cid, 0) + 1
    chosen = [cid for cid, _ in sorted(found.items(), key=lambda kv: -kv[1])][:5]
    rows = []
    for cid in chosen:
        c = lib.concepts[cid]
        ns = lib.ns_top.get(cid, [])[:2]
        sd = lib.siddur_top.get(cid, [])[:1]
        links = [f'<a href="{lib.ns_url(pid, 2)}">{bi(*lib.ns_ref(pid))}</a>' for pid in ns]
        links += [f'<a href="{lib.block_url(key, 2)}">{bi(f"Siddur HaRashash · HB{lib.blocks[key]["vol"]} · PDF {lib.blocks[key]["pdf"]}", f"סידור הרש״ש · HB{lib.blocks[key]["vol"]} · עמ׳ {lib.blocks[key]["pdf"]}")}</a>' for key in sd]
        rows.append(f'<div class="pa-rs-concept"><p class="pa-rs-term"><a href="../../rashash/glossary/#c-{cid}">{bi(c["en"], c["he"])}</a></p>'
                    f'<p class="pa-rs-def">{bi(c["def_en"], c["def_he"])}</p><p class="pa-rs-links">{" · ".join(links)}</p></div>')
    if rows:
        lead = bi(f"The concepts this Parashah's Zohar speaks of most, and where the Rashash develops them.",
                  "המושגים שזוהר הפרשה מרבה לדבר בהם, והיכן הרש״ש מפתח אותם.")
    else:
        lead = bi("When a Zohar lesson on this Parashah appears, its concepts are linked here to Nahar Shalom and the Siddur HaRashash.",
                  "כאשר יופיע שיעור זוהר על פרשה זו, מושגיו יקושרו כאן לנהר שלום ולסידור הרש״ש.")
    cards = (f'<div class="pa-cards"><a class="pa-card" href="../../rashash/nahar-shalom/">{bi("Nahar Shalom", "נהר שלום", "span", "pa-card-title")}'
             f'{bi("The Rashash on the system of the Ari: Hebrew, abbreviations explained, English after approval.", "הרש״ש על שיטת האר״י: עברית, ראשי תיבות מבוארים, אנגלית לאחר אישור.", "span", "pa-card-text")}</a>'
             f'<a class="pa-card" href="../../rashash/siddur/">{bi("Siddur HaRashash", "סידור הרש״ש", "span", "pa-card-title")}'
             f'{bi("The kavanot of the prayers, in the transcriptions of the azara project.", "כוונות התפילה, בתעתיקי פרויקט עזרה.", "span", "pa-card-text")}</a>'
             f'<a class="pa-card" href="../../rashash/glossary/">{bi("Glossary", "מילון מושגים", "span", "pa-card-title")}'
             f'{bi("Concepts and abbreviations, linked to the Zohar, Nahar Shalom and the Siddur.", "מושגים וראשי תיבות, מקושרים לזוהר, לנהר שלום ולסידור.", "span", "pa-card-text")}</a></div>')
    return f'<p class="pa-note">{lead}</p>' + "".join(rows) + cards


def record_section(record):
    link = record.get("zohar_link") or {}
    return (link.get("section") or "").replace("Zohar, ", "") or record.get("en", "")


# ------------------------------------------------------------------ the lesson data and button
def soncino(section):
    path = DATA / "soncino" / f"{slug(section)}.json.gz"
    if not path.exists():
        return None
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        return json.load(handle)


def leshem():
    lib = library()
    block = lib.blocks.get(f"{LESHEM[0]}:{LESHEM[1]}")
    if not block:
        return None
    return {"he": block["t"], "ref": f"Siddur HaRashash, HB{LESHEM[0]}, PDF {block['pdf']}", "url": lib.block_url(f"{LESHEM[0]}:{LESHEM[1]}", 2),
            "en": lib.siddur_en.get(f"{LESHEM[0]}:{LESHEM[1]}", [None])[0]}


def lesson_data(edition, record):
    lib = library()
    info = LESSONS[edition["id"]]
    text = soncino(info["section"])
    en = {}
    if text:
        for c, chapter in enumerate(text["chapters"], 1):
            for n, p in enumerate(chapter, 1):
                if p:
                    en[f"{c}:{n}"] = p
    links, ns, siddur = {}, {}, {}
    for cid in info["concepts"]:
        links[cid] = {"ns": lib.ns_top.get(cid, [])[:6], "siddur": lib.siddur_top.get(cid, [])[:4]}
        for pid in links[cid]["ns"]:
            section, p = lib.ns_para[pid]
            ref = lib.ns_ref(pid)
            ns[pid] = {"he": p["he"], "ref": list(ref), "url": lib.ns_url(pid, 2),
                       **({"en": lib.ns_en[pid][0], "status": lib.ns_en[pid][1]} if pid in lib.ns_en else {})}
        for key in links[cid]["siddur"]:
            b = lib.blocks[key]
            siddur[key] = {"he": b["t"], "heading": b["heading"], "pdf": b["pdf"], "vol": b["vol"], "folio": b["folio"],
                           "url": lib.block_url(key, 2), **({"en": lib.siddur_en[key][0]} if key in lib.siddur_en else {})}
    moharan = None
    m = record.get("moharan") if record else None
    if m:
        moharan = {"ref": m["ref"], "heRef": m.get("heRef") or m["ref"], "url": m["url"],
                   "credit": f'Hebrew: {m["versions"]["he"]} ({m["licenses"]["he"]}) · English: {m["versions"]["en"]} ({m["licenses"]["en"]}) · via Sefaria',
                   "sections": [{"n": s["n"], "he": s["he"][:3], "en": s["en"][:3]} for s in m["sections"][:3]]}
    glossary = {cid: {k: lib.concepts[cid][k] for k in ("en", "he", "def_en", "def_he")} for cid in info["concepts"]}
    return {"schema": 1, "edition": edition["id"], "section": info["section"], "en": en, "refs": info["refs"],
            "links": links, "ns": ns, "siddur": siddur, "glossary": glossary,
            "abbr": {k.replace('"', "״"): v for k, v in lib.glossary["abbreviations"].items()},
            "leshem": leshem(), "moharan": moharan,
            "credits": {"soncino": {"title": text["version"], "license": text["license"]} if text else None,
                        "ns": lib.ns["edition"], "siddur": lib.siddur["edition"],
                        "translation": translation_credit("nahar-shalom")},
            "sefaria": f"https://www.sefaria.org/Zohar,_{info['section'].replace(' ', '_')}"}


def learn_button(edition, data_path, next_id, record):
    return (f'<a class="lh-start" href="#lehrhaus" data-lh-start hidden data-lh-data="{attr(data_path)}" data-lh-edition="{attr(edition["id"])}"'
            f' data-lh-parashah-en="{attr(edition["parashah"].get("en", ""))}" data-lh-parashah-he="{attr(edition["parashah"].get("he", ""))}"'
            f' data-lh-next="{attr(f"../{next_id}/" if next_id else "")}">{bi("Begin learning", "בואו נלמד")}</a>')


def add_learning(page_path, edition, record, next_id):
    text = page_path.read_text(encoding="utf-8")
    if "data-lh-start" in text:
        return False
    for needle in ("</head>", '<div class="reading-actions">'):
        if text.count(needle) != 1:
            raise ValueError(f"Cannot place the Lehrhaus in {page_path}: {needle}")
    text = text.replace("</head>", '<link rel="stylesheet" href="../../assets/learn.css"><script defer src="../../assets/learn-voices.js"></script>'
                                   '<script defer src="../../assets/learn.js"></script></head>')
    text = text.replace('<div class="reading-actions">', '<div class="reading-actions">' + learn_button(edition, f"../../lehrhaus/{edition['id']}.json.gz", next_id, record))
    page_path.write_text(text, encoding="utf-8")
    return True


def build(site, catalogue, entries, resolve):
    site = Path(site)
    for name in ("learn.js", "learn-voices.js", "learn.css", "rashash.css"):
        shutil.copyfile(ASSETS / name, site / "assets" / name)
    overview_page(site)
    dapim = nahar_shalom_pages(site)
    volumes = siddur_pages(site)
    glossary_page(site)
    editions = [e for e in catalogue["editions"] if e["id"] in LESSONS]
    editions.sort(key=lambda e: e["id"])
    added = 0
    for k, edition in enumerate(editions):
        found = resolve(edition["parashah"]["he"], entries)
        record = found[0] if found else None
        write_gz(site / "lehrhaus" / f"{edition['id']}.json.gz", lesson_data(edition, record))
        next_id = editions[k + 1]["id"] if k + 1 < len(editions) else ""
        added += add_learning(site / "shiur" / edition["id"] / "index.html", edition, record, next_id)
    return {"lehrhaus": added, "nahar_shalom_pages": dapim, "siddur_volumes": volumes}


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()
