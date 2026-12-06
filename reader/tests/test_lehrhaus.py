"""Lehrhaus and Rashash library: sources, concept index, translation approval and the build step."""
import gzip
import json
import os
import re
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from reader.lehrhaus import build as B
from reader.lehrhaus import concepts as C
from reader.lehrhaus import translations as TR

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "reader/lehrhaus/data"


def gz(path):
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        return json.load(handle)


class SourceTests(unittest.TestCase):
    def test_nahar_shalom_is_complete_and_ordered(self):
        ns = gz(DATA / "nahar-shalom.json.gz")
        sections = ns["sections"]
        self.assertEqual((len(sections), sum(len(s["paras"]) for s in sections)), (93, 899))
        self.assertEqual((sections[0]["id"], sections[-1]["id"]), ("2a", "48a"))
        self.assertEqual({s["part"] for s in sections[:16]}, {"rechovot"})
        ids = [p["id"] for s in sections for p in s["paras"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(re.fullmatch(r"[0-9a-f]{64}", ns["source"]["sha256"]))

    def test_siddur_keeps_all_nine_transcriptions_and_their_status(self):
        siddur = gz(DATA / "siddur-harashash.json.gz")
        self.assertEqual([v["id"] for v in siddur["volumes"]], ["21376", "21375", "21519", "21520", "21521", "21518", "21721", "21722", "21723"])
        for volume in siddur["volumes"]:
            self.assertTrue(volume["status"] and volume["pages"], volume["id"])
        leshem = next(b for p in siddur["volumes"][2]["pages"] for b in p["blocks"] if b.get("i") == "L0034")
        self.assertIn("⟨יאהדונהי⟩", leshem["t"])

    def test_soncino_is_public_domain_and_aligned_with_the_lessons(self):
        index = json.loads((DATA / "soncino/index.json").read_text())
        self.assertEqual(index["license"], "Public Domain")
        vayeshev = gz(DATA / "soncino/vayeshev.json.gz")
        self.assertEqual(sum(len(c) for c in vayeshev["chapters"]), 285)
        lesson = (ROOT / "site/shiur/5787-2026-12-05/index.html").read_text()
        refs = {(int(c), int(n)) for c, n in re.findall(r'data-source-ref="Zohar, Vayeshev (\d+):(\d+)"', lesson)}
        have = {(c + 1, n + 1) for c, ch in enumerate(vayeshev["chapters"]) for n, _ in enumerate(ch)}
        self.assertEqual(refs, have)
        for row in vayeshev["chapters"]:
            for p in row:
                self.assertNotRegex(p, r"<(?!/?(?:i|b|small|sup|br|em|strong)>)")


class ConceptTests(unittest.TestCase):
    def test_same_concept_in_zohar_words_and_rashash_abbreviations(self):
        self.assertIn("zeir-anpin", C.counts("וְהַאי אִיהוּ זְעֵיר אַנְפִּין"))
        self.assertIn("zeir-anpin", C.counts('ונמצא כי דז"א מקבל'))
        self.assertIn("abba-imma", C.counts('ואו"א שקיבלו'))
        self.assertNotIn("abba-imma", C.counts("רִבִּי אַבָּא פָּתַח"))      # R. Abba is a person

    def test_abbreviations_are_found_through_prefixes(self):
        self.assertEqual(C.find_abbreviation('דזו"ן')[1], 'זו"ן')
        self.assertEqual(C.find_abbreviation("ובחי'")[1], "בחי'")
        self.assertIsNone(C.find_abbreviation('תשע"ז'))

    def test_markup_never_changes_the_letters(self):
        text = 'ידוע כי ה\' נקודות (צ"ה ע"ב) יצאו מעינים דא"ק ⟨יאהדונהי⟩ ⟦?⟧ <x>'
        html = B.hebrew_html(text)
        self.assertIn('<abbr class="rs-abbr"', html)
        self.assertIn('<span class="ns-folio">(צ"ה ע"ב)</span>', html)
        self.assertNotIn("<x>", html)
        visible = re.sub(r"<[^>]+>", "", html).replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").replace("&#x27;", "'").replace("&quot;", '"')
        self.assertEqual(visible.replace("[?]", "⟦?⟧"), text.replace("⟨", "").replace("⟩", ""))

    def test_glossary_is_bilingual_and_patterns_compile(self):
        g = C.glossary()
        for concept in g["concepts"]:
            for key in ("id", "en", "he", "def_en", "def_he", "patterns"):
                self.assertTrue(concept[key], (concept["id"], key))
        self.assertEqual(len(C.compiled()), len(g["concepts"]))
        for key, (en, he) in g["abbreviations"].items():
            self.assertTrue(en and he and ('"' in key or "'" in key), key)


class TranslationTests(unittest.TestCase):
    def test_every_entry_belongs_to_a_paragraph_and_approval_is_recorded(self):
        ids = {pid for _, pid, _ in TR.ns_paragraphs()}
        for pid, entry in TR.load("nahar-shalom")["paragraphs"].items():
            self.assertIn(pid, ids)
            self.assertIn(entry.get("status"), ("draft", "approved"))
            self.assertTrue(entry.get("en", "").strip(), pid)
            if entry["status"] == "approved":
                self.assertTrue(entry.get("approved_by") and entry.get("approved_on"), pid)

    def test_siddur_entries_belong_to_a_heading_or_paragraph(self):
        keys = {key for _, _, key, _, _ in TR.siddur_blocks()}
        self.assertTrue(keys and all(re.fullmatch(r"\d+:[A-Z]\d+-?[A-Z]?\d*", k) for k in keys))
        for key, entry in TR.load("siddur")["paragraphs"].items():
            self.assertIn(key, keys)
            self.assertTrue(entry.get("en", "").strip(), key)
        self.assertFalse(TR.has_words("⟨יוד⟩ ⟨הי⟩ ⟨ואו⟩ ⟨הי⟩"))
        self.assertTrue(TR.has_words("וְיִטֹּוֽל יָדָיו ⟨יוד⟩"))

    def test_drafts_stay_off_the_website_unless_previewing(self):
        fake = {"work": "nahar-shalom", "paragraphs": {"2a-1": {"en": "draft text", "status": "draft"},
                                                       "2a-2": {"en": "approved text", "status": "approved", "approved_by": "X", "approved_on": "2026-12-06"}}}
        with mock.patch.object(TR, "load", return_value=fake):
            with mock.patch.dict(os.environ, {"LEHRHAUS_DRAFTS": ""}):
                self.assertEqual(TR.visible("nahar-shalom"), {"2a-2": ("approved text", "approved")})
            with mock.patch.dict(os.environ, {"LEHRHAUS_DRAFTS": "1"}):
                self.assertEqual(set(TR.visible("nahar-shalom")), {"2a-1", "2a-2"})


    def test_standing_approval_publishes_new_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            with mock.patch.object(TR, "STORE", Path(tmp)):
                TR.add("nahar-shalom", {"2a-1": "before"}, 1, "T")
                self.assertEqual(TR.visible("nahar-shalom"), {})
                TR.approve_all("nahar-shalom", "Mario")
                self.assertEqual(TR.visible("nahar-shalom")["2a-1"][1], "approved")
                TR.add("nahar-shalom", {"2a-2": "after"}, 2, "T")
                self.assertEqual(TR.load("nahar-shalom")["paragraphs"]["2a-2"]["approved_by"], "Mario")
                TR.withdraw_all("nahar-shalom")
                TR.add("nahar-shalom", {"2a-3": "later"}, 3, "T")
                self.assertNotIn("2a-3", TR.visible("nahar-shalom"))

    def test_portion_files_are_merged_and_published_under_the_standing_approval(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = Path(tmp)
            (store / "nahar-shalom").mkdir()
            (store / "nahar-shalom.en.json").write_text(json.dumps({"work": "nahar-shalom", "approval": {"by": "Mario", "on": "2026-12-06"},
                                                                    "paragraphs": {"2a-1": {"en": "main", "status": "approved"}}}))
            (store / "nahar-shalom/teil-02-x.json").write_text(json.dumps({"work": "nahar-shalom", "portion": 2, "translator": "T", "date": "2026-12-07",
                                                                         "paragraphs": {"2a-1": "ignored", "2a-2": "from portion"}}))
            with mock.patch.object(TR, "STORE", store):
                shown = TR.visible("nahar-shalom")
                self.assertEqual(shown["2a-1"][0], "main")                       # the main file wins
                self.assertEqual(shown["2a-2"], ("from portion", "approved"))
                TR.save("nahar-shalom", TR.load("nahar-shalom"))
                self.assertNotIn("2a-2", json.loads((store / "nahar-shalom.en.json").read_text())["paragraphs"])

    def test_portion_files_are_well_formed(self):
        for work in ("nahar-shalom", "siddur"):
            for file in TR.portions(work):
                part = json.loads(file.read_text(encoding="utf-8"))
                self.assertRegex(file.name, r"^teil-\d{2,3}-[0-9a-z-]+\.json$")
                self.assertEqual(part["work"], work)
                self.assertTrue(part["paragraphs"] and part["translator"] and re.fullmatch(r"\d{4}-\d{2}-\d{2}", part["date"]))

    def test_the_editor_has_approved_both_works(self):
        for work in ("nahar-shalom", "siddur"):
            self.assertEqual(TR.approval(work)["by"], "Mario")


class BuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from reader import parashah_panel
        cls.tmp = tempfile.TemporaryDirectory()
        cls.site = Path(cls.tmp.name) / "_site"
        shutil.copytree(ROOT / "site", cls.site)
        with mock.patch.dict(os.environ, {"LEHRHAUS_DRAFTS": ""}):
            B.library.cache_clear()
            parashah_panel.build(cls.site)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()
        B.library.cache_clear()

    def test_every_lesson_gets_one_start_button_and_its_data(self):
        catalogue = json.loads((self.site / "data/catalogue.json").read_text())
        for edition in catalogue["editions"]:
            html = (self.site / "shiur" / edition["id"] / "index.html").read_text()
            self.assertEqual(html.count("data-lh-start"), 1, edition["id"])
            self.assertEqual(html.count('src="../../assets/learn.js"'), 1)
            data = gz(self.site / "lehrhaus" / f"{edition['id']}.json.gz")
            refs = set(re.findall(r'data-source-ref="Zohar, [^"]+? (\d+:\d+)"', html))
            self.assertTrue(set(data["en"]) <= refs and set(data["refs"]) <= refs, edition["id"])
            for cid, links in data["links"].items():
                self.assertTrue(all(pid in data["ns"] for pid in links["ns"]), cid)
                self.assertTrue(all(key in data["siddur"] for key in links["siddur"]), cid)
            self.assertIsNotNone(data["leshem"])

    def test_library_pages_are_self_contained(self):
        pages = [self.site / "rashash/index.html", self.site / "rashash/glossary/index.html",
                 self.site / "rashash/nahar-shalom/2/index.html", self.site / "rashash/siddur/21376/index.html"]
        for page in pages:
            html = page.read_text()
            self.assertIn("Content-Security-Policy", html)
            self.assertNotRegex(html, r"<script(?![^>]*\bsrc=\"(?:\.\./)+assets/site\.js\")")
            self.assertNotIn("Draft · not yet approved", html)
        daf2 = (self.site / "rashash/nahar-shalom/2/index.html").read_text()
        self.assertIn("It is known that the five points", daf2)
        self.assertIn("approved for publication by Mario", daf2)
        self.assertEqual(len(list((self.site / "rashash/nahar-shalom").glob("*/index.html"))), 47)
        self.assertEqual(len(list((self.site / "rashash/siddur").glob("*/index.html"))), 9)

    def test_the_build_is_repeatable(self):
        from reader import parashah_panel
        before = (self.site / "shiur/5787-2026-12-05/index.html").read_text()
        parashah_panel.build(self.site)
        self.assertEqual(before, (self.site / "shiur/5787-2026-12-05/index.html").read_text())

    @unittest.skipUnless(shutil.which("node"), "node not installed")
    def test_scripts_parse(self):
        for name in ("learn.js", "learn-voices.js"):
            subprocess.run(["node", "--check", str(ROOT / "reader/lehrhaus/assets" / name)], check=True)


if __name__ == "__main__":
    unittest.main()
