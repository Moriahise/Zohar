"""English translations of Nahar Shalom and the Siddur HaRashash: drafts, review and approval.

Drafts live in reader/lehrhaus/translations/<work>.en.json. The website shows a paragraph's English
only after it has been approved; until then it shows the Hebrew and the glossary. A local preview
build can show drafts, clearly marked:  LEHRHAUS_DRAFTS=1 python3 reader/parashah_panel.py --site _site

  python3 reader/lehrhaus/translations.py status
  python3 reader/lehrhaus/translations.py review nahar-shalom 2a            # side by side, Markdown
  python3 reader/lehrhaus/translations.py approve nahar-shalom 2a 2b --by "Name"
  python3 reader/lehrhaus/translations.py approve nahar-shalom 2a-3 --by "Name"
  python3 reader/lehrhaus/translations.py revoke nahar-shalom 2a-3
  python3 reader/lehrhaus/translations.py approve-all nahar-shalom --by "Name"   # standing approval: every pass goes online
  python3 reader/lehrhaus/translations.py withdraw-all nahar-shalom              # end the standing approval
  python3 reader/lehrhaus/translations.py todo nahar-shalom                 # next sections without a draft
  Portions: one file per portion in translations/<work>/teil-NN-<range>.json; just upload it there.
  python3 reader/lehrhaus/translations.py add nahar-shalom drafts.json --pass 2 --by "translator"
      drafts.json: {"2a-1": "English …", …}; adds drafts, never overwrites an approved paragraph
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORE = HERE / "translations"
WORKS = {"nahar-shalom": "nahar-shalom.json.gz", "siddur": "siddur-harashash.json.gz"}


def path(work):
    return STORE / f"{work}.en.json"


def portions(work):
    """Portion files: translations/<work>/teil-NN-*.json, each uploaded on its own.
    {"work", "portion", "translator", "date", "paragraphs": {id: English}}"""
    folder = STORE / work
    return sorted(folder.glob("teil-*.json")) if folder.is_dir() else []


def load(work):
    p = path(work)
    data = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {"work": work, "language": "en", "paragraphs": {}}
    standing = data.get("approval")
    for file in portions(work):
        part = json.loads(file.read_text(encoding="utf-8"))
        if part.get("work") != work:
            raise ValueError(f"{file.name} belongs to {part.get('work')}, not {work}")
        for pid, en in part["paragraphs"].items():
            if pid in data["paragraphs"]:
                continue          # the main file wins: a revoked or corrected paragraph stays as it is there
            entry = {"en": en.strip(), "status": "draft", "pass": part["portion"], "translator": part["translator"],
                     "date": part["date"], "portion": file.name}
            if standing:
                entry.update(status="approved", approved_by=standing["by"], approved_on=part["date"])
            data["paragraphs"][pid] = entry
    return data


def save(work, data):
    """Writes the main file only; paragraphs that come unchanged from a portion file stay in it."""
    STORE.mkdir(parents=True, exist_ok=True)
    own = {pid: e for pid, e in data["paragraphs"].items() if "portion" not in e}
    data = {**data, "paragraphs": dict(sorted(own.items(), key=lambda kv: order_key(kv[0])))}
    path(work).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def order_key(pid):
    head, _, n = pid.partition("-")
    digits = "".join(ch for ch in head if ch.isdigit())
    return (int(digits or 0), head[len(digits):], int(n) if n.isdigit() else 0, pid)


def show_drafts():
    return os.environ.get("LEHRHAUS_DRAFTS") == "1"


def visible(work):
    """{paragraph id: (english, status)} for the build: approved only, or drafts too in a preview build."""
    out = {}
    for pid, entry in load(work)["paragraphs"].items():
        if entry.get("status") == "approved" or (show_drafts() and entry.get("en")):
            out[pid] = (entry["en"], entry.get("status", "draft"))
    return out


def approval(work):
    """The editor's standing approval for a work, or None. With it, every new pass is published as approved."""
    return load(work).get("approval")


def approve_all(work, by, note=""):
    data = load(work)
    today = date.today().isoformat()
    data["approval"] = {"by": by, "on": today, "scope": "all passes",
                        "note": note or "Standing approval: English translations of this work are published online, pass by pass."}
    for entry in data["paragraphs"].values():
        if entry.get("status") != "approved":
            entry.update(status="approved", approved_by=by, approved_on=today)
    save(work, data)
    return len(data["paragraphs"])


def withdraw_all(work):
    data = load(work)
    data.pop("approval", None)
    save(work, data)


def source(work):
    with gzip.open(HERE / "data" / WORKS[work], "rt", encoding="utf-8") as handle:
        return json.load(handle)


def ns_paragraphs():
    return [(s["id"], p["id"], p["he"]) for s in source("nahar-shalom")["sections"] for p in s["paras"]]


NAME = re.compile(r"⟨[^⟩]*⟩")
LETTER = re.compile(r"[א-ת]")


def siddur_blocks():
    """[(volume id, pdf page, key "volume:block", kind h|p, Hebrew)] for every heading and paragraph of the Siddur.
    Table rows (name combinations, squares) are left out: they are not translated."""
    out = []
    for volume in source("siddur")["volumes"]:
        for page in volume["pages"]:
            for block in page["blocks"]:
                if block["k"] in ("h", "p") and block.get("i"):
                    out.append((volume["id"], page["pdf"], f'{volume["id"]}:{block["i"]}', block["k"], block["t"]))
    return out


def has_words(he):
    """True when a block has Hebrew words of its own besides divine names and letter combinations."""
    return len(LETTER.findall(NAME.sub(" ", he))) >= 2


def select(work, targets):
    data = load(work)
    chosen = []
    for target in targets:
        if "-" in target:
            chosen += [target] if target in data["paragraphs"] else []
        else:
            chosen += [pid for pid in data["paragraphs"] if pid.split("-")[0] == target]
    return data, chosen


def status():
    out = {}
    paragraphs = ns_paragraphs()
    data = load("nahar-shalom")["paragraphs"]
    out["nahar-shalom"] = {"paragraphs": len(paragraphs),
                           "drafted": sum(1 for _, pid, _ in paragraphs if pid in data),
                           "approved": sum(1 for _, pid, _ in paragraphs if data.get(pid, {}).get("status") == "approved"),
                           "words_drafted": sum(len(he.split()) for _, pid, he in paragraphs if pid in data),
                           "words_total": sum(len(he.split()) for _, _, he in paragraphs)}
    siddur = load("siddur")["paragraphs"]
    blocks = [b for b in siddur_blocks() if has_words(b[4])]
    out["siddur"] = {"blocks": len(blocks),
                     "drafted": sum(1 for b in blocks if b[2] in siddur),
                     "approved": sum(1 for b in blocks if siddur.get(b[2], {}).get("status") == "approved"),
                     "words_drafted": sum(len(b[4].split()) for b in blocks if b[2] in siddur),
                     "words_total": sum(len(b[4].split()) for b in blocks)}
    for work in WORKS:
        out[work]["standing_approval"] = approval(work)
    return out


def todo(work, limit=6):
    data = load(work)["paragraphs"]
    sections = []
    for sid, pid, _ in ns_paragraphs():
        if pid not in data and sid not in sections:
            sections.append(sid)
    return sections[:limit]


def add(work, drafts, pass_no, by):
    data = load(work)
    known = ({pid for _, pid, _ in ns_paragraphs()} if work == "nahar-shalom"
             else {key for _, _, key, _, _ in siddur_blocks()})
    added = skipped = 0
    for pid, en in drafts.items():
        if known is not None and pid not in known:
            raise ValueError(f"Unknown paragraph {pid}")
        if data["paragraphs"].get(pid, {}).get("status") == "approved":
            skipped += 1
            continue
        entry = {"en": en.strip(), "status": "draft", "pass": pass_no, "translator": by, "date": date.today().isoformat()}
        standing = data.get("approval")
        if standing:
            entry.update(status="approved", approved_by=standing["by"], approved_on=date.today().isoformat())
        data["paragraphs"][pid] = entry
        added += 1
    data.setdefault("method", "AI-assisted draft translation (Claude, Anthropic). Abbreviations are written out; square brackets mark words "
                              "added for sense; references to the Ari's writings are given by their English titles. To be reviewed and approved "
                              "paragraph by paragraph before publication.")
    save(work, data)
    return {"added": added, "kept_approved": skipped}


def review(work, sid):
    data = load(work)["paragraphs"]
    lines = [f"# {work} {sid} · review", ""]
    for s, pid, he in ns_paragraphs():
        if s != sid:
            continue
        entry = data.get(pid, {})
        lines += [f"## {pid} · {entry.get('status', 'missing')}", "", he, "", entry.get("en", "(no draft)"), ""]
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    r = sub.add_parser("review"); r.add_argument("work", choices=WORKS); r.add_argument("section")
    t = sub.add_parser("todo"); t.add_argument("work", choices=WORKS)
    a = sub.add_parser("approve"); a.add_argument("work", choices=WORKS); a.add_argument("targets", nargs="+"); a.add_argument("--by", required=True)
    v = sub.add_parser("revoke"); v.add_argument("work", choices=WORKS); v.add_argument("targets", nargs="+")
    d = sub.add_parser("add"); d.add_argument("work", choices=WORKS); d.add_argument("file"); d.add_argument("--pass", dest="pass_no", type=int, required=True)
    d.add_argument("--by", required=True)
    w = sub.add_parser("approve-all"); w.add_argument("work", choices=WORKS); w.add_argument("--by", required=True); w.add_argument("--note", default="")
    x = sub.add_parser("withdraw-all"); x.add_argument("work", choices=WORKS)
    args = parser.parse_args(argv)
    if args.cmd == "approve-all":
        print(f"standing approval set; {approve_all(args.work, args.by, args.note)} paragraph(s) approved")
        return 0
    if args.cmd == "withdraw-all":
        withdraw_all(args.work)
        print("standing approval withdrawn; approved paragraphs stay approved (use revoke to unpublish)")
        return 0
    if args.cmd == "add":
        print(json.dumps(add(args.work, json.loads(Path(args.file).read_text(encoding="utf-8")), args.pass_no, args.by)))
        return 0
    if args.cmd == "status":
        print(json.dumps(status(), ensure_ascii=False, indent=1))
    elif args.cmd == "review":
        print(review(args.work, args.section))
    elif args.cmd == "todo":
        print(" ".join(todo(args.work)))
    else:
        data, chosen = select(args.work, args.targets)
        for pid in chosen:
            entry = data["paragraphs"][pid]
            entry.pop("portion", None)          # a changed paragraph is kept in the main file from now on
            if args.cmd == "approve":
                entry.update(status="approved", approved_by=args.by, approved_on=date.today().isoformat())
            else:
                entry["status"] = "draft"
                entry.pop("approved_by", None); entry.pop("approved_on", None)
        save(args.work, data)
        print(f"{args.cmd}: {len(chosen)} paragraph(s)")


if __name__ == "__main__":
    sys.exit(main())
