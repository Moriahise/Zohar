"""The concept index: which Lurianic concepts a Hebrew or Aramaic text speaks of.

The same patterns read the Zohar (Aramaic, full words), Nahar Shalom (Rashash's abbreviations)
and the Siddur HaRashash, so a Zohar paragraph can be joined to the places in Nahar Shalom and in
the Siddur that develop the same concept. Links say "by concept"; they never claim that Nahar
Shalom comments on that Zohar paragraph.
"""
from __future__ import annotations

import json
import math
import re
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).resolve().parent
MARKS = re.compile(r"[֑-ׇ]")
PREFIX = "(?:[ודבלהמכש]{0,3})"


def normalize(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = MARKS.sub("", text).replace("״", '"').replace("׳", "'").replace("־", " ")
    return text.replace("⟨", " ").replace("⟩", " ").replace("⟦?⟧", " ")


@lru_cache(maxsize=1)
def glossary():
    return json.loads((HERE / "glossary.json").read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def compiled():
    out = []
    for concept in glossary()["concepts"]:
        words = sorted({normalize(p).strip() for p in concept["patterns"]}, key=len, reverse=True)
        body = "|".join(re.escape(w).replace(r"\ ", r"\s+") for w in words)
        out.append((concept["id"], re.compile(rf'(?<![א-ת"\']){PREFIX}(?:{body})(?![א-ת])')))
    # "R. Abba", "R. Yose" etc. are people, not configurations.
    return out


RABBI = re.compile(r'(?:רבי|ר\'|רב)\s+(?:אבא|יוסף|יצחק|יעקב|דוד|משה)(?![א-ת])')


def counts(text):
    t = RABBI.sub(" ", normalize(text))
    found = {}
    for cid, rx in compiled():
        n = len(rx.findall(t))
        if n:
            found[cid] = n
    return found


def words(text):
    return max(1, len(normalize(text).split()))


def density(found, text, cid):
    return found.get(cid, 0) / math.sqrt(words(text))


def ranked(found, idf, limit=3, floor=0.0):
    scored = sorted(((n * idf.get(cid, 1.0), cid) for cid, n in found.items()), reverse=True)
    return [cid for score, cid in scored if score > floor][:limit]


def idf_of(documents):
    """documents: list of {concept: count}."""
    n = max(1, len(documents))
    df = {}
    for doc in documents:
        for cid in doc:
            df[cid] = df.get(cid, 0) + 1
    return {cid: math.log((n + 1) / (d + 0.5)) for cid, d in df.items()}


def top_places(items, cid, limit, *, min_count=2, per_group=None):
    """items: [(id, text, counts, group)] -> best ids for one concept, by density."""
    scored = sorted(((density(c, text, cid), pid, group) for pid, text, c, group in items if c.get(cid, 0) >= min_count),
                    reverse=True)
    out, groups = [], {}
    for _, pid, group in scored:
        if per_group and groups.get(group, 0) >= per_group:
            continue
        groups[group] = groups.get(group, 0) + 1
        out.append(pid)
        if len(out) >= limit:
            break
    return out


# ------------------------------------------------------------------ abbreviations
@lru_cache(maxsize=1)
def abbreviations():
    table = {}
    for key, (en, he) in glossary()["abbreviations"].items():
        table[normalize(key)] = (en, he)
    return table


TOKEN = re.compile(r'[א-ת֑-ׇ]+(?:["״׳\'][א-ת֑-ׇ]*)+')


def find_abbreviation(token):
    """Return (prefix, base, (en, he)) for a token such as דזו"ן, or None."""
    plain = normalize(token)
    table = abbreviations()
    for cut in range(0, 4):
        prefix, base = plain[:cut], plain[cut:]
        if cut and not re.fullmatch("[ודבלהמכש]+", prefix):
            break
        if base in table:
            return prefix, base, table[base]
    return None
