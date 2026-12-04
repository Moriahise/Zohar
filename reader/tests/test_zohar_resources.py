from copy import deepcopy
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import tempfile
import unittest
from unittest.mock import patch
from reader import parashah_panel as panel,zohar_resources as resources

ROOT=Path(__file__).resolve().parents[2]

class ResourceTests(unittest.TestCase):
    def test_exact_parashah_mappings_and_honest_missing_sections(self):
        catalogue=resources.resources()['parashot']
        self.assertEqual(len(catalogue),54)
        self.assertEqual([x['ref'] for x in catalogue['bereshit']['sulam']],['Sulam on Zohar, Bereshit I','Sulam on Zohar, Bereshit II'])
        self.assertEqual(catalogue['vayeshev']['mikdash'][0]['ref'].split()[0],'Mikdash')
        self.assertEqual(catalogue['masei']['sulam'],[])
        self.assertEqual(catalogue['devarim']['sulam'],[])
        self.assertEqual(catalogue['ki-tavo']['chadash'][0]['ref'],'Zohar Chadash, Ki Tavo')
        self.assertIn('Sulam on Zohar, Sifra DiTzniuta',[r['ref'] for r in catalogue['terumah']['sulam']])

    def test_intro_has_all_88_sections_and_explicit_provider_gap(self):
        data=resources.introduction()
        self.assertEqual(len(data['chapters']),88)
        self.assertEqual(sum(len(x['paragraphs']) for x in data['chapters']),196)
        self.assertEqual(data['missing_english_refs'],['Introduction to Sulam Commentary 41:5'])
        self.assertEqual(data['license'],'CC-BY')
        self.assertNotIn('he',data)
        with tempfile.TemporaryDirectory() as temporary:
            resources.build_introduction(Path(temporary),panel.bi)
            text=(Path(temporary)/'reference/sulam-introduction/index.html').read_text()
            self.assertIn('id="sulam-41-5"',text)
            self.assertIn('id="sulam-88-9"',text)
            self.assertIn('Avi Steinhart',text)
            self.assertIn('CC-BY',text)

    def test_changed_cache_or_unexplained_gap_is_rejected(self):
        original=resources.read('sulam-introduction.en.json')
        altered=deepcopy(original);altered['chapters'][-1]['paragraphs'].pop()
        with patch.object(resources,'read',return_value=altered):
            with self.assertRaises(ValueError):resources.introduction()
        altered.pop('sha256');altered['sha256']=sha256(json.dumps(altered,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        with patch.object(resources,'read',return_value=altered):
            with self.assertRaises(ValueError):resources.introduction()

    def test_safe_source_html_preserves_footnote_content(self):
        text=resources.safe_html('<b onclick="bad()">Text</b><sup class="footnote-marker">1</sup><i class="footnote">A complete note</i><script>bad()</script>')
        self.assertEqual(text,'<b>Text</b><sup>1</sup><i>A complete note</i>')

    def test_deployment_preserves_all_approved_articles_sources_and_input_files(self):
        def hashes(folder):return {p.relative_to(folder).as_posix():sha256(p.read_bytes()).hexdigest() for p in folder.rglob('*') if p.is_file()}
        before=hashes(ROOT/'site')
        with tempfile.TemporaryDirectory() as temporary:
            target=Path(temporary)/'output';shutil.copytree(ROOT/'site',target)
            expected=len(json.loads((target/'data/catalogue.json').read_text())['editions'])
            self.assertEqual(panel.build(target),expected)
            for original in (ROOT/'site/shiur').glob('*/index.html'):
                modified=(target/original.relative_to(ROOT/'site')).read_text()
                article=r'<article class="lesson-body">.*?</article>'
                self.assertEqual(re.search(article,original.read_text(),re.S).group(),re.search(article,modified,re.S).group())
                self.assertIn('id="pa-tab-sulam"',modified)
                self.assertIn('role="tabpanel"',modified)
            for original in (ROOT/'site/shiur').rglob('*'):
                if original.is_file() and (original.suffix=='.txt' or original.parent.name=='sources'):
                    self.assertEqual(original.read_bytes(),(target/original.relative_to(ROOT/'site')).read_bytes())
            self.assertEqual(len(list((target/'parashah').glob('*/index.html'))),54)
            self.assertIn('· Zohar', (target/'parashah/vayeshev/index.html').read_text())
        self.assertEqual(hashes(ROOT/'site'),before)
