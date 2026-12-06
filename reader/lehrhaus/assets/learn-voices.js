/* Beit Midrash · the words of the guide for the weekly Zohar. Five teachers, many ways of saying the same thing.
   Every entry is [English, Hebrew]. {name} etc. are filled in by learn.js.
   "all" lines are shared; a role's own lines are preferred for that role. */
window.LEHRHAUS_VOICES = {
  roles: {
    chavruta: { en: 'Chavruta', he: 'חַבְרוּתָא', mark: 'ח',
      blurb: ['Your study partner: reads the Aramaic with you, asks, and wonders aloud.', 'שותף ללימוד: קורא איתכם את הארמית, שואל ותוהה בקול.'],
      depth: -1, ask: 0.5, contrast: 0.45, reflect: 0.3, questionFirst: true, prefer: { concept: 1, moharan: 1 } },
    rav: { en: 'Rav', he: 'רַב', mark: 'ר',
      blurb: ['A teacher who explains passage by passage and opens every concept.', 'מורה המבאר מאמר אחר מאמר ופותח כל מושג.'],
      depth: 0, ask: 0, contrast: 0.25, reflect: 0.15, questionFirst: false, prefer: { concept: 2, nahar: 1 } },
    rosh: { en: 'Rosh Yeshiva', he: 'רֹאשׁ יְשִׁיבָה', mark: 'ר״י',
      blurb: ['Demanding: why this verse, what does the Zohar ask, how does the Rashash build it.', 'תובעני: למה הפסוק הזה, מה הזוהר שואל, ואיך הרש״ש בונה זאת.'],
      depth: 1, ask: 0.55, contrast: 0.6, reflect: 0.1, questionFirst: true, prefer: { nahar: 2, concept: 1 } },
    chacham: { en: 'Scholar', he: 'תַּלְמִיד חָכָם', mark: 'ת״ח',
      blurb: ['Reads closely: the wording, the abbreviations, Nahar Shalom beside the Zohar.', 'קורא מקרוב: הלשון, ראשי התיבות, ונהר שלום לצד הזוהר.'],
      depth: 1, ask: 0.2, contrast: 0.35, reflect: 0.15, questionFirst: false, prefer: { nahar: 2, siddur: 1, concept: 1 } },
    yoetz: { en: 'Mentor', he: 'יוֹעֵץ', mark: 'י',
      blurb: ['Asks what the passage means for your prayer and your week.', 'שואל מה המאמר אומר לתפילתכם ולשבוע שלכם.'],
      depth: 0, ask: 0, contrast: 0.25, reflect: 0.45, questionFirst: false, prefer: { siddur: 2, moharan: 2, concept: 1 } }
  },
  lines: {
    greet: {
      chavruta: [['{daypart}, chavruta! The Zohar on {parashah} is open. Shall we?', '{daypart}, חברותא! הזוהר על {parashah} פתוח. נתחיל?'],
        ['{daypart}! Sit with me over the Zohar of {parashah}.', '{daypart}! שבו איתי על זוהר פרשת {parashah}.'],
        ['There you are. {daypart}. I have {parashah} in front of me.', 'הנה אתם. {daypart}. פרשת {parashah} לפניי.']],
      rav: [['{daypart}. Welcome. This week we learn the Zohar on {parashah}.', '{daypart}. ברוכים הבאים. השבוע נלמד את הזוהר על פרשת {parashah}.'],
        ['{daypart}. Let us open the Zohar of {parashah}, calmly and with attention.', '{daypart}. נפתח את זוהר פרשת {parashah}, בנחת ובתשומת לב.'],
        ['{daypart}. Good that you came. Rabbi Shimon is waiting for us in {parashah}.', '{daypart}. טוב שבאתם. רבי שמעון מחכה לנו בפרשת {parashah}.']],
      rosh: [['{daypart}. Sit. {parashah}: we ask what the Zohar asks, and why.', '{daypart}. שבו. {parashah}: נשאל מה הזוהר שואל, ולמה.'],
        ['{daypart}. The Zohar on {parashah}. Every verse it brings is a question. Let us find them.', '{daypart}. הזוהר על {parashah}. כל פסוק שהוא מביא הוא שאלה. נמצא אותן.'],
        ['{daypart}. Today the Zohar and the Rashash on {parashah}: the image and the system.', '{daypart}. היום הזוהר והרש״ש על {parashah}: הדימוי והשיטה.']],
      chacham: [['{daypart}. We read the Zohar of {parashah} word by word.', '{daypart}. נקרא את זוהר פרשת {parashah} מילה במילה.'],
        ['{daypart}. {parashah}: first the Aramaic, then the concepts, then the Rashash.', '{daypart}. {parashah}: קודם הארמית, אחר כך המושגים, ואחר כך הרש״ש.'],
        ['{daypart}. Let us listen to the language of the Zohar on {parashah}.', '{daypart}. נקשיב ללשון הזוהר על פרשת {parashah}.']],
      yoetz: [['{daypart}. Take a breath. The Zohar of {parashah} has a word for this week.', '{daypart}. ננשום רגע. לזוהר של {parashah} יש מילה לשבוע הזה.'],
        ['{daypart}. Before Shabbat comes, a little light from the Zohar on {parashah}.', '{daypart}. לפני שתבוא השבת, מעט אור מהזוהר על {parashah}.'],
        ['{daypart}. Whatever your week has held, {parashah} has room for it.', '{daypart}. מה שלא היה השבוע, יש לו מקום ב{parashah}.']]
    },
    resume: { all: [['Welcome back. We continue at {ref}.', 'ברוכים השבים. ממשיכים ב{ref}.'],
      ['Good to see you again. We stopped at {ref}.', 'טוב לראותכם שוב. עצרנו ב{ref}.'],
      ['Let us pick up the thread at {ref}.', 'נמשיך את החוט ב{ref}.']] },
    unit: { all: [['Today: {unit}, {count} passages.', 'היום: {unit}, {count} מאמרים.'],
      ['We will learn {unit}: {count} passages.', 'נלמד את {unit}: {count} מאמרים.'],
      ['{unit} lies before us, {count} passages.', '{unit} לפנינו, {count} מאמרים.']] },
    leshemIntro: { all: [['The Rashash teaches to begin every holy act with Leshem Yichud. We say it as it stands in his Siddur.', 'הרש״ש מלמד לפתוח כל מעשה קודש ב„לשם יחוד“. נאמר אותו כפי שהוא בסידורו.'],
      ['First the intention: Leshem Yichud, from the Siddur HaRashash.', 'קודם הכוונה: „לשם יחוד“, מסידור הרש״ש.'],
      ['Before anything, as the Siddur HaRashash says: Leshem Yichud.', '„קודם כל דבר יאמר“, כדברי סידור הרש״ש: לשם יחוד.']] },
    leshemNote: { all: [['The names in it are meditated in thought; the voice passes over them.', 'השמות שבו מכוונים במחשבה; הקול עובר עליהם.'],
      ['The divine names are held in the mind, not spoken.', 'את השמות מחזיקים במחשבה ואין אומרים אותם.']] },
    prayerIntro: { all: [['And now the prayer of Rabbi Nechunya ben HaKanah on entering the house of study.', 'ועתה תפילת רבי נחוניא בן הקנה בכניסתו לבית המדרש.'],
      ['Rabbi Nechunya prayed as he entered the beit midrash. Let us pray with his words.', 'רבי נחוניא היה מתפלל בכניסתו לבית המדרש. נתפלל בלשונו.']] },
    afterPrayer: { all: [['Amen. Now we open the Zohar.', 'אמן. עכשיו פותחים את הזוהר.'], ['Amen. Let us begin.', 'אמן. נתחיל.'], ['Amen. Into the text.', 'אמן. אל המקור.']] },
    guiding: { all: [['Keep the guiding question of this week with you:', 'החזיקו איתכם את השאלה המנחה של השבוע:'],
      ['One question will walk with us the whole way:', 'שאלה אחת תלווה אותנו כל הדרך:'],
      ['This is the question we carry into the text:', 'זו השאלה שאנו נושאים אל המקור:']] },
    section: {
      all: [['Next station: {title}.', 'התחנה הבאה: {title}.'], ['A new station: {title}.', 'תחנה חדשה: {title}.'], ['We come to {title}.', 'אנו מגיעים ל{title}.']],
      rav: [['Station: {title}. First what the shiur sees here, then the text.', 'תחנה: {title}. קודם מה שהשיעור רואה כאן, ואחר כך המקור.']],
      yoetz: [['{title}. Let the title speak to you for a moment.', '{title}. תנו לכותרת לדבר אליכם רגע.']],
      rosh: [['{title}. Read the summary, then check it against the Aramaic.', '{title}. קראו את הסיכום, ואחר כך בדקו אותו מול הארמית.']]
    },
    first: { all: [['The opening, {ref}.', 'הפתיחה, {ref}.'], ['We start at {ref}.', 'נתחיל ב{ref}.'], ['Here is {ref}, the first passage.', 'הנה {ref}, המאמר הראשון.']] },
    zohar: { all: [['{ref}.', '{ref}.'], ['On to {ref}.', 'הלאה, {ref}.'], ['The Zohar continues, {ref}.', 'הזוהר ממשיך, {ref}.'], ['Next, {ref}.', 'הבא, {ref}.']] },
    opening: { all: [['{ref}: a sage opens a discourse. Listen for the verse he chooses.', '{ref}: חכם פותח בדרשה. הקשיבו לפסוק שהוא בוחר.'],
      ['{ref}: “He opened and said…” Which verse, and why here?', '{ref}: „פתח ואמר“. איזה פסוק, ולמה כאן?']] },
    story: { all: [['{ref}: the companions are on the road. A story, then a teaching.', '{ref}: החברים בדרך. מעשה, ואחריו תורה.'],
      ['{ref}: the Zohar tells what happened. Watch the people.', '{ref}: הזוהר מספר מה שאירע. שימו לב לאנשים.']] },
    verse: { all: [['{ref}: the verse is the door; the Zohar walks through it.', '{ref}: הפסוק הוא הפתח; הזוהר נכנס דרכו.'],
      ['{ref}: see how a single word of the verse carries the passage.', '{ref}: ראו איך מילה אחת מן הפסוק נושאת את המאמר.']] },
    noEnglish: { all: [['The Soncino translators passed over this passage; read the Aramaic slowly, the concepts will help.', 'מתרגמי סונצינו דילגו על מאמר זה; קראו את הארמית לאט, והמושגים יעזרו.'],
      ['No English of this passage in the Soncino edition. Tap any word.', 'אין לקטע זה תרגום אנגלי במהדורת סונצינו. געו בכל מילה.']] },
    conceptAsk: {
      all: [['Which concept do you hear in this passage? I hear {name}. Shall I open it?', 'איזה מושג אתם שומעים במאמר הזה? אני שומע {name}. לפתוח אותו?']],
      chavruta: [['Wait, what is {name} doing here? Do you know, or shall we look?', 'רגע, מה עושה כאן {name}? אתם יודעים, או שנבדוק?']],
      rosh: [['Before I explain: what is {name}, in one sentence?', 'לפני שאסביר: מה זה {name}, במשפט אחד?']]
    },
    concept: {
      all: [['Behind these words stands a concept: {name}.', 'מאחורי המילים עומד מושג: {name}.'], ['Let us name what the passage touches: {name}.', 'נקרא בשם למה שהמאמר נוגע בו: {name}.'],
        ['A word on {name}.', 'מילה על {name}.']],
      rav: [['Here you need one concept to follow: {name}.', 'כאן צריך מושג אחד כדי להמשיך: {name}.']],
      chacham: [['The language points to {name}. Here is what the term means.', 'הלשון רומזת ל{name}. זה פירוש המונח.']],
      yoetz: [['{name}: not only a term, also a way of looking at your own life.', '{name}: לא רק מונח, גם דרך להסתכל על חייכם.']]
    },
    nahar: {
      all: [['The Rashash develops {name} in Nahar Shalom, {ref}.', 'הרש״ש מפתח את {name} בנהר שלום, {ref}.'],
        ['Now the Rashash: Nahar Shalom on {name}, {ref}.', 'ועתה הרש״ש: נהר שלום על {name}, {ref}.'],
        ['Where the Zohar shows an image, the Rashash builds a system. Nahar Shalom, {ref}.', 'היכן שהזוהר מראה דימוי, הרש״ש בונה שיטה. נהר שלום, {ref}.']],
      rosh: [['Compare with the Rashash, {ref}. What does his system add to the Zohar on {name}?', 'השוו לרש״ש, {ref}. מה מוסיפה שיטתו לזוהר בעניין {name}?']],
      chacham: [['Nahar Shalom, {ref}. Point at the abbreviations, they open themselves.', 'נהר שלום, {ref}. הצביעו על ראשי התיבות, והם נפתחים.']]
    },
    naharLink: { all: [['This is a link by concept, not a commentary on our passage: both speak of {name}.', 'זהו קישור לפי מושג, לא פירוש על המאמר שלנו: שניהם מדברים ב{name}.'],
      ['The Rashash is not explaining this line; he explains {name}, which this line touches.', 'הרש״ש אינו מבאר שורה זו; הוא מבאר את {name}, שהשורה נוגעת בו.']] },
    naharEn: { all: [['This passage of Nahar Shalom is not yet translated; the English is added pass by pass. The abbreviations are explained; tap them.', 'קטע זה של נהר שלום עדיין לא תורגם; האנגלית מתווספת שלב אחר שלב. ראשי התיבות מבוארים; געו בהם.']] },
    siddur: {
      all: [['Where {name} becomes prayer: the Siddur HaRashash.', 'היכן ש{name} נעשה תפילה: סידור הרש״ש.'], ['And in the Siddur of the Rashash, {name} is a kavanah.', 'ובסידור הרש״ש, {name} הוא כוונה.']],
      yoetz: [['What we learn should become prayer. Here {name} in the Siddur HaRashash.', 'מה שלומדים צריך להיעשות תפילה. הנה {name} בסידור הרש״ש.']],
      chacham: [['The same concept, now between the words of the prayer: Siddur HaRashash, part {part}.', 'אותו מושג, עכשיו בין תיבות התפילה: סידור הרש״ש, חלק {part}.']]
    },
    moharan: { all: [['Rebbe Nachman also speaks to this Parashah, in Likutei Moharan {ref}.', 'גם רבי נחמן מדבר על פרשה זו, בליקוטי מוהר״ן {ref}.'],
      ['A different voice on the same Parashah: Likutei Moharan {ref}.', 'קול אחר על אותה פרשה: ליקוטי מוהר״ן {ref}.']] },
    more: { all: [['Also open here: {names}.', 'עוד פתוחים כאן: {names}.'], ['If you want, there is more: {names}.', 'אם תרצו, יש עוד: {names}.']],
      chavruta: [['Should we look at {names} too?', 'נסתכל גם ב{names}?']] },
    contrastAsk: { all: [['Which opens the passage more for you: the Zohar’s image or the Rashash’s system?', 'מה פותח לכם את המאמר יותר: הדימוי של הזוהר או השיטה של הרש״ש?']],
      rosh: [['Choose: does the Rashash explain the Zohar here, or does he move beyond it?', 'הכריעו: האם הרש״ש מבאר כאן את הזוהר, או שהוא הולך מעבר לו?']] },
    contrastReact: { all: [['{pick}: then hold on to it, and let {other} sharpen it.', '{pick}: אם כן החזיקו בו, ותנו ל{other} לחדד אותו.'],
      ['Good. {pick} first; {other} will come back to you.', 'טוב. קודם {pick}; {other} עוד יחזור אליכם.']] },
    bothReact: { all: [['Both. The Rashash said his system is the Zohar unfolded.', 'שניהם. הרש״ש אמר ששיטתו היא הזוהר בהתפרסותו.'], ['Yes: the image needs the system, and the system needs the image.', 'כן: הדימוי צריך את השיטה, והשיטה צריכה את הדימוי.']] },
    reflect: {
      all: [['Pause at {ref}. What stays with you?', 'עצרו ב{ref}. מה נשאר איתכם?'], ['A moment of quiet after {ref}.', 'רגע של שקט אחרי {ref}.']],
      yoetz: [['Where in your week did you meet what {ref} describes?', 'היכן בשבוע שלכם פגשתם את מה ש{ref} מתאר?'], ['Hold {ref} for a breath. Is there a prayer in it for you?', 'החזיקו את {ref} לנשימה אחת. יש בו תפילה בשבילכם?']],
      chavruta: [['Honestly, I need a moment after {ref}. You too?', 'בכנות, אני צריך רגע אחרי {ref}. גם אתם?']]
    },
    recap: { all: [['{count} passages so far. Voices with us: {voices}.', '{count} מאמרים עד כה. הקולות איתנו: {voices}.'], ['We have read {count} passages, with {voices}.', 'קראנו {count} מאמרים, עם {voices}.']] },
    pickReact: { all: [['{name}, gladly.', '{name}, בשמחה.'], ['Yes, {name}.', 'כן, {name}.'], ['Let us hear {name}.', 'נשמע את {name}.']] },
    wordHit: { all: [['“{word}”: this is {name}.', '„{word}“: זהו {name}.'], ['You chose “{word}”. It belongs to {name}.', 'בחרתם „{word}“. היא שייכת ל{name}.']] },
    wordAbbr: { all: [['{word} is short for {full}.', '{word} הוא ראשי תיבות של {full}.'], ['{word}: read {full}.', '{word}: קרא {full}.']] },
    wordNone: { all: [['“{word}” is not one of our concepts. Look it up in Jastrow on Sefaria.', '„{word}“ אינה בין המושגים שלנו. חפשו אותה במילון יאסטרוב בספריא.']] },
    noteAck: { all: [['Written down. We go on.', 'נכתב. ממשיכים.'], ['Saved with this passage.', 'נשמר עם המאמר הזה.']] },
    jumpAck: { all: [['To {ref}, then.', 'אל {ref}, אם כן.'], ['Jumping to {ref}.', 'קופצים ל{ref}.']] },
    none: { all: [['This one we let speak for itself.', 'את זה נניח לדבר בעד עצמו.'], ['No commentary here; just the passage.', 'כאן בלי פירוש; רק המאמר.']] },
    last: { all: [['That was the last passage of this unit.', 'זה היה המאמר האחרון ביחידה.'], ['We have reached the end of the unit.', 'הגענו לסוף היחידה.']] },
    summary: { all: [['We learned {unit}: {count} passages.', 'למדנו את {unit}: {count} מאמרים.'], ['{unit} is behind us, {count} passages.', '{unit} מאחורינו, {count} מאמרים.']] },
    voicesHeard: { all: [['With us were {voices}.', 'היו איתנו {voices}.'], ['We heard {voices}.', 'שמענו את {voices}.']] },
    guidingBack: { all: [['Back to the guiding question. Can you answer it now?', 'חזרה לשאלה המנחה. האם תוכלו לענות עליה עכשיו?'], ['Here is our question again. Has the answer changed?', 'הנה שוב השאלה שלנו. האם התשובה השתנתה?']] },
    synthesis: { all: [['The shiur brings the route together:', 'השיעור מחבר את המסלול:'], ['Now the stations as one:', 'ועתה התחנות כאחת:']] },
    discussIntro: { all: [['For the study table, three questions. Choose one and answer it.', 'לשולחן הלימוד, שלוש שאלות. בחרו אחת וענו עליה.'], ['Questions to keep the conversation going. Which one is yours?', 'שאלות להמשך השיחה. איזו מהן שלכם?']] },
    quizIntro: { all: [['A short review of the concepts we met.', 'חזרה קצרה על המושגים שפגשנו.'], ['Let us check the concepts, three quick questions.', 'נבדוק את המושגים, שלוש שאלות קצרות.']] },
    quizAsk: { all: [['Which of these describes {name}?', 'איזה מאלה מתאר את {name}?'], ['{name}: which explanation fits?', '{name}: איזה ביאור מתאים?']] },
    quizRight: { all: [['Exactly.', 'בדיוק.'], ['Yes, that is it.', 'כן, זהו.'], ['Right.', 'נכון.']] },
    quizWrong: { all: [['Not quite. {name} is this:', 'לא בדיוק. {name} הוא זה:'], ['Close, but {name} means this:', 'קרוב, אבל {name} פירושו זה:']] },
    quizScore: { all: [['{knew} of {count}. Well learned.', '{knew} מתוך {count}. למדתם היטב.'], ['{knew} out of {count} concepts are yours.', '{knew} מתוך {count} מושגים הם שלכם.']] },
    notesBack: { all: [['Your notes and questions from today:', 'ההערות והשאלות שלכם מהיום:']] },
    further: { all: [['To go further:', 'להמשך הלימוד:'], ['If you want more:', 'אם תרצו עוד:']] },
    hodaahIntro: { all: [['We close as Rabbi Nechunya closed, with thanks.', 'נסיים כפי שסיים רבי נחוניא, בהודאה.'], ['And now the Hodaah on leaving the house of study.', 'ועתה ההודאה ביציאה מבית המדרש.']] },
    farewell: {
      all: [['Shabbat shalom, and may the light of this learning stay with you.', 'שבת שלום, ויהי אור הלימוד הזה עמכם.'], ['Until next week, with the Zohar.', 'עד השבוע הבא, עם הזוהר.']],
      chavruta: [['That was good. Same time next week?', 'היה טוב. באותה שעה בשבוע הבא?']],
      yoetz: [['Take one sentence of today into Shabbat.', 'קחו משפט אחד מהיום אל השבת.']]
    },
    noHebrewVoice: { all: [['This browser has no Hebrew voice; the Aramaic and Hebrew are shown but not read.', 'בדפדפן זה אין קול עברי; הארמית והעברית מוצגות ואינן נקראות.']] },
    learnerVoice: { all: [['Show me {name}.', 'הראו לי את {name}.'], ['What about {name}?', 'ומה עם {name}?']] },
    learnerWord: { all: [['What is “{word}”?', 'מה זה „{word}“?']] },
    learnerJump: { all: [['Take me to {ref}.', 'קחו אותי ל{ref}.']] }
  },
  prayers: {
    enter: {
      title: ['On entering the house of study · Rabbi Nechunya ben HaKanah', 'בכניסה לבית המדרש · רבי נחוניא בן הקנה'],
      he: 'יְהִי רָצוֹן מִלְּפָנֶיךָ ה׳ אֱלֹהַי, שֶׁלֹּא יֶאֱרַע דְּבַר תַּקָּלָה עַל יָדִי, וְלֹא אֶכָּשֵׁל בִּדְבַר הֲלָכָה, וְיִשְׂמְחוּ בִּי חֲבֵרַי, וְלֹא אוֹמַר עַל טָמֵא טָהוֹר וְלֹא עַל טָהוֹר טָמֵא, וְלֹא יִכָּשְׁלוּ חֲבֵרַי בִּדְבַר הֲלָכָה, וְאֶשְׂמַח בָּהֶם.',
      en: 'May it be Thy will, O Lord my God, that no offence occur through me; that I stumble not in the matter of Halakah; that my colleagues have occasion to rejoice in me; that I pronounce not anything clean that is unclean, or unclean that is clean; that my colleagues stumble not through me in the matter of Halakah; and that I may have occasion to rejoice in them.'
    },
    leave: {
      title: ['Hodaah · on leaving the house of study', 'הוֹדָאָה · ביציאה מבית המדרש'],
      he: 'מוֹדֶה אֲנִי לְפָנֶיךָ ה׳ אֱלֹהַי, שֶׁשַּׂמְתָּ חֶלְקִי מִיּוֹשְׁבֵי בֵּית הַמִּדְרָשׁ, וְלֹא שַׂמְתָּ חֶלְקִי מִיּוֹשְׁבֵי קְרָנוֹת. שֶׁאֲנִי מַשְׁכִּים וְהֵם מַשְׁכִּימִים: אֲנִי מַשְׁכִּים לְדִבְרֵי תוֹרָה, וְהֵם מַשְׁכִּימִים לִדְבָרִים בְּטֵלִים. אֲנִי עָמֵל וְהֵם עֲמֵלִים: אֲנִי עָמֵל וּמְקַבֵּל שָׂכָר, וְהֵם עֲמֵלִים וְאֵינָם מְקַבְּלִים שָׂכָר. אֲנִי רָץ וְהֵם רָצִים: אֲנִי רָץ לְחַיֵּי הָעוֹלָם הַבָּא, וְהֵם רָצִים לִבְאֵר שַׁחַת.',
      en: 'I give thanks before Thee, O Lord my God, that Thou hast set my portion with those who sit in the House of Study and not with those who sit at street-corners; for I and they rise early: I to words of Torah, but they to vain matters; I and they labour, but I labour and receive a reward whereas they labour and receive no reward; I and they hasten: I to the life of the world to come, but they to the pit of destruction.'
    },
    leshem: {
      title: ['Leshem Yichud · Siddur HaRashash', 'לְשֵׁם יִחוּד · סידור הרש״ש'],
      explain: 'A declaration of intention said before a commandment: that the act be for the sake of the union of the Holy One, blessed be He, and His Shechinah, in awe and love, to join the name Yod-Hei (Abba and Imma) with Vav-Hei (Ze\'ir Anpin and Nukva) in complete union, in the name of all Israel. (Explanation, not a translation.)',
      explainHe: 'הצהרת כוונה הנאמרת לפני מצוה: שהמעשה יהיה לשם יחוד הקדוש ברוך הוא ושכינתיה, בדחילו ורחימו, לייחד שם י״ה (אבא ואמא) בו״ה (זעיר אנפין ונוקביה) ביחודא שלים, בשם כל ישראל.'
    },
    source: ['Berakhot 28b (Mishnah Berakhot 4:2) · English: A. Cohen, Tractate Berakot, Cambridge 1921 (Public Domain)', 'ברכות כח ע״ב (משנה ברכות ד, ב)']
  }
};
