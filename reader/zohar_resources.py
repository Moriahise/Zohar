"""Verified Zohar resource links and the licensed English Sulam introduction.

No network access at publication time. References follow the provider's index;
folio numbering is never inferred from the lesson's chapter/paragraph numbers.
"""
from __future__ import annotations
from hashlib import sha256
from html import escape
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parents[1]
AIDS=ROOT/'reader/parashah-aids'

def read(name):return json.loads((AIDS/name).read_text(encoding='utf-8'))

def resources():
    data=read('resources.json')
    if data.get('schema')!=1 or len(data.get('parashot',{}))!=54:
        raise ValueError('The resource catalogue must cover all 54 Parashot')
    for row in data['parashot'].values():
        for links in row.values():
            for item in links:
                parsed=urlparse(item['url'])
                if parsed.scheme!='https' or parsed.netloc!='www.sefaria.org' or not item['ref']:
                    raise ValueError('Unverified external resource link')
    return data

def card(url,en,he,description_en,description_he,bi,scope=None):
    parsed=urlparse(url)
    if not url.startswith('../../') and (parsed.scheme!='https' or parsed.netloc not in {'www.sefaria.org','moriahise.github.io'}):
        raise ValueError('Unsupported study link')
    external=parsed.scheme=='https'
    attrs=' target="_blank" rel="noopener noreferrer"' if external else ''
    badge=('<span class="pa-resource-scope">'+bi(*scope)+'</span>') if scope else ''
    return '<a class="pa-card" href="'+escape(url,quote=True)+'"'+attrs+'>'+badge+bi(en,he,'span','pa-card-title')+bi(description_en,description_he,'span','pa-card-text')+'</a>'

def sulam_pane(record,bi):
    data=resources();links=data['parashot'].get(record['slug'],{}).get('sulam',[])
    cards=[]
    for item in links:
        cards.append(card(item['url'],item['ref'],'הסולם · '+item['he_ref'],
            'Read the complete named section on Sefaria. Hebrew commentary; English is available for selected sections.',
            'לקריאת המדור המלא בספריא. הפירוש בעברית; תרגום לאנגלית זמין לחלק מן המדורים.',bi,('This Parashah / associated section','הפרשה / מדור נלווה')))
    if not links:
        cards.append('<p class="pa-note">'+bi('The Sulam index has no separate section named for this Parashah. Use the complete catalogue or its introductions below.',
            'במפתח הסולם אין מדור עצמאי בשם פרשה זו. אפשר לעיין במפתח המלא ובהקדמות שלהלן.')+'</p>')
    cards.append(card('../../reference/sulam-introduction/','Introduction to Sulam Commentary · English','פתיחה לפירוש הסולם · אנגלית',
        'Read the licensed English edition here: 88 sections, with the provider’s paragraph boundaries and any missing entry identified.',
        'המהדורה האנגלית ברישיון פתוח לקריאה כאן: 88 סעיפים, תוך שמירת גבולות הפסקאות וציון כל מקום חסר אצל הספק.',bi,('Local text · CC-BY','טקסט מקומי · CC-BY')))
    cards.append(card(data['works']['sulam']['url'],'Sulam · complete catalogue','הסולם · המפתח המלא',
        'Yehuda Leib HaLevi Ashlag. On Sefaria, highlighted kabbalistic terms can open glossary explanations.',
        'רבי יהודה לייב הלוי אשלג. בספריא אפשר לפתוח ביאורי מושגים קבליים באמצעות המונחים המסומנים.',bi,('Full work','החיבור המלא')))
    return '<div class="pa-cards">'+''.join(cards)+'</div><p class="pa-credit">'+bi('Sulam commentary links open the provider’s full text. The local English introduction is a separate work, with its own edition and attribution.',
        'קישורי פירוש הסולם פותחים את המקור המלא באתר הספק. הפתיחה האנגלית המקומית היא חיבור נפרד, עם מהדורה וייחוס משלו.')+'</p>'

def classical_pane(record,bi):
    data=resources();assigned=data['parashot'].get(record['slug'],{});cards=[]
    descriptions={
        'mikdash':('Shalom Buzaglo · Hebrew, Zholkva 1864 (Public Domain). The link follows Sefaria’s explicit Parashah range.',
                   'רבי שלום בוזגלו · עברית, זולקווה תרכ״ד (נחלת הכלל). הקישור עוקב אחר תחום הפרשה המפורש במפתח ספריא.'),
        'ketem':('Shimon ibn Lavi · Hebrew, Livorno 1795 (Public Domain). The indexed commentary covers the Genesis portions.',
                 'רבי שמעון אבן לביא · עברית, ליוורנו תקנ״ה (נחלת הכלל). הפירוש הממופה כאן עוסק בפרשות בראשית.')}
    for key in ['mikdash','ketem']:
        work=data['works'][key]
        for item in assigned.get(key,[]):
            cards.append(card(item['url'],work['title']+' · '+record['en'],work['he_title']+' · '+record['he'],*descriptions[key],bi,
                ('Matched Parashah range','תחום הפרשה במפתח')))
    work=data['works']['ohr']
    cards.append(card(work['url'],'Ohr HaChammah · complete catalogue','אור החמה · המפתח המלא',
        'Avraham Azulai · Hebrew, Peremyshl 1896–1898 (Public Domain). Browse by the commentary’s own volume and folio references.',
        'רבי אברהם אזולאי · עברית, פרמישלה תרנ״ו–תרנ״ח (נחלת הכלל). עיון לפי הכרך והדף של הפירוש עצמו.',bi,
        ('Whole-work catalogue','מפתח החיבור כולו')))
    return '<p class="pa-note">'+bi('These commentaries use their own printed folio references. A lesson’s chapter number is not automatically a commentary’s page number.',
        'למפרשים אלה מראי מקום לפי דפי הדפוס שלהם. מספר פרק בשיעור אינו מתחלף אוטומטית במספר דף בפירוש.')+'</p><div class="pa-cards">'+''.join(cards)+'</div><p class="pa-credit">'+bi(
        'Reference ranges: Sefaria’s Parashah index, checked 4 December 2026.',
        'תחומי ההפניות: מפתח הפרשות בספריא, נבדק ב־4 בדצמבר 2026.')+'</p>'

def chadash_cards(record,bi):
    data=resources();cards=[]
    for item in data['parashot'].get(record['slug'],{}).get('chadash',[]):
        cards.append(card(item['url'],'Zohar Chadash · '+record['en'],'זוהר חדש · '+record['he'],
            'A separate Zohar Chadash section with its own numbering. Read its full source on Sefaria.',
            'מדור נפרד בזוהר חדש, במספור משלו. המקור המלא לקריאה בספריא.',bi,('Separate work','חיבור נפרד')))
    return ''.join(cards)

def reference_pane(record,bi):
    data=resources();cards=[chadash_cards(record,bi)]
    cards.append(card(data['works']['tikkunei']['url'],'Tikkunei Zohar','תיקוני הזוהר',
        'A separate work organized by Tikkunim. Sefaria offers the Hebrew/Aramaic text and translations where available.',
        'חיבור נפרד המסודר לפי תיקונים. בספריא מצויים המקור ותרגומים במקומות שבהם הם זמינים.',bi,('Full-work catalogue','מפתח החיבור כולו')))
    cards.append(card('https://moriahise.github.io/Jastrow/','Jastrow · dictionary','יאסטרוב · מילון',
        'Look up rabbinic Hebrew and Aramaic vocabulary in your dictionary workspace.',
        'חיפוש אוצר מילים בלשון חכמים ובארמית בסביבת המילון שלך.',bi))
    link=record.get('zohar_link')
    if link:
        cards.append(card(link['url']+'?lang=bi&with=Commentary','Zohar with connected commentaries','זוהר עם פירושים מקושרים',
            'Open this Parashah on Sefaria, select a passage and inspect its related texts and source connections.',
            'פתיחת הפרשה בספריא, בחירת פסקה ועיון במקורות ובפירושים המקושרים אליה.',bi))
    return '<div class="pa-cards">'+''.join(cards)+'</div>'

class SourceHTML(HTMLParser):
    """Keep the complete licensed text, including footnote content, without active HTML."""
    KEEP={'b','strong','i','em','small','br','sup','sub'}
    def __init__(self):super().__init__(convert_charrefs=True);self.out=[];self.skip=0
    def handle_starttag(self,tag,attrs):
        if tag in {'script','style','iframe','object'}:self.skip+=1
        elif not self.skip and tag in self.KEEP:self.out.append('<'+tag+'>')
        elif not self.skip and tag in {'p','div'}:self.out.append('<br>')
    def handle_endtag(self,tag):
        if tag in {'script','style','iframe','object'}:self.skip=max(0,self.skip-1)
        elif not self.skip and tag in self.KEEP and tag!='br':self.out.append('</'+tag+'>')
    def handle_data(self,data):
        if not self.skip:self.out.append(escape(data,quote=False))

def safe_html(text):
    parser=SourceHTML();parser.feed(text);parser.close();return ''.join(parser.out)

def introduction():
    data=read('sulam-introduction.en.json');value=dict(data);expected=value.pop('sha256')
    actual=sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    if actual!=expected or data['license']!='CC-BY' or data['language']!='en' or data['version']!='The Sefaria Sulam, 2023':
        raise ValueError('Unverified Sulam introduction edition')
    if [c['n'] for c in data['chapters']]!=list(range(1,89)) or len(data['paragraph_counts'])!=88:
        raise ValueError('Incomplete Sulam introduction chapters')
    supplied={f"Introduction to Sulam Commentary {c['n']}:{p['n']}" for c in data['chapters'] for p in c['paragraphs'] if p['html'].strip()}
    required={f'Introduction to Sulam Commentary {n}:{p}' for n,count in enumerate(data['paragraph_counts'],1) for p in range(1,count+1)}
    if supplied|set(data['missing_english_refs'])!=required or supplied&set(data['missing_english_refs']):
        raise ValueError('Unexplained missing Sulam introduction paragraphs')
    return data

def build_introduction(site,bi):
    data=introduction();sections=[]
    for chapter in data['chapters']:
        n=chapter['n'];paragraphs={p['n']:p['html'] for p in chapter['paragraphs']}
        rows=[]
        for number in range(1,data['paragraph_counts'][n-1]+1):
            ref=f'Introduction to Sulam Commentary {n}:{number}'
            if number in paragraphs:
                content='<div class="pa-source-en" lang="en" dir="ltr">'+safe_html(paragraphs[number])+'</div>'
            else:
                content='<div class="pa-note">'+bi('The provider has no separately indexed English text at this reference. Read the original on Sefaria.',
                    'אצל הספק אין כאן טקסט אנגלי במספור נפרד. המקור לקריאה בספריא.')+'</div>'
            rows.append(f'<section class="pa-intro-paragraph" id="sulam-{n}-{number}" data-source-ref="{ref}"><a class="pa-ref" href="https://www.sefaria.org/Introduction_to_Sulam_Commentary.{n}.{number}" target="_blank" rel="noopener noreferrer">{n}:{number} ↗</a>'+content+'</section>')
        sections.append(f'<section id="section-{n}"><h2>'+bi('Section '+str(n),'סעיף '+str(n))+'</h2>'+''.join(rows)+'</section>')
    nav=' '.join(f'<a href="#section-{n}">{n}</a>' for n in range(1,89))
    attribution='Yehuda Leib HaLevi Ashlag · The Sefaria Sulam, 2023 · Translation: Avi Steinhart · Managing editor: Jason Rappoport · Editor: Zev Bannett · Content editor: Barak Hoffman · Copy-editor: Suri Brand · CC-BY · via Sefaria.'
    body='<main id="main" class="pa-page pa-introduction"><a href="../../">'+bi('← Zohar library','ספריית הזוהר ←')+'</a><h1>'+bi(data['title'],data['he_title'])+'</h1><p class="pa-note">'+bi(
        'English edition · 88 sections · 196 supplied English paragraphs. Sefaria has no separately indexed English paragraph at 41:5; the place is marked below. The Hebrew text opens on Sefaria.',
        'מהדורה באנגלית · 88 סעיפים · 196 פסקאות אנגליות שסופקו. בספריא אין פסקה אנגלית במספור נפרד ב־41:5; המקום מסומן להלן. הטקסט העברי נפתח בספריא.')+'</p><p class="pa-credit">'+escape(attribution)+' <a href="'+data['license_info_url']+'" target="_blank" rel="noopener noreferrer">Edition and licence ↗</a></p><nav class="pa-intro-nav" aria-label="Introduction sections">'+nav+'</nav>'+''.join(sections)+'</main>'
    page='<!doctype html><html lang="en" dir="ltr" class="no-js" data-mode="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Introduction to Sulam Commentary · Zohar</title><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\' data:; connect-src \'self\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'"><link rel="stylesheet" href="../../assets/site.css"><link rel="stylesheet" href="../../assets/parashah.css"><script defer src="../../assets/site.js"></script></head><body><header class="site-header"><a class="wordmark" href="../../">ZOHAR · זוהר</a><div class="language-controls" role="group" aria-label="Interface language"><button data-mode-set="en" aria-pressed="true">EN</button><button data-mode-set="he" aria-pressed="false" lang="he">עב</button><button data-mode-set="parallel" aria-pressed="false">EN | עב</button></div></header>'+body+'</body></html>'
    dest=Path(site)/'reference/sulam-introduction';dest.mkdir(parents=True,exist_ok=True)
    (dest/'index.html').write_text(page,encoding='utf-8')
