"""Exercise guided examples and saved delayed transfer across simulated local dates."""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=root/'index.html')
mode = parser.add_mutually_exclusive_group()
mode.add_argument('--computing',action='store_true',help='Exercise England KS3 binary and California Grade 7 data reviews')
mode.add_argument('--survey',action='store_true',help='Exercise England KS4 statistics and California high school modeling')
mode.add_argument('--scale-rate',action='store_true',help='Exercise England KS3 and California Grade 7 maths instead')
mode.add_argument('--primary-physical',action='store_true',help='Exercise England Year 4 Sound and California Grade 4 Energy')
mode.add_argument('--energy',action='store_true',help='Exercise England KS4 household energy and California high school thermal models')
mode.add_argument('--upper-physical',action='store_true',help='Exercise England circuits and California momentum')
mode.add_argument('--reaction-mass',action='store_true',help='Exercise England reaction mass and California atom accounting')
mode.add_argument('--first-science',action='store_true',help='Exercise England Year 1 plants and California Grade 1 design')
mode.add_argument('--first-maths',action='store_true',help='Exercise England Year 1 measures and California Grade 1 lengths')
mode.add_argument('--year3-maths',action='store_true',help='Exercise England Year 3 fractions and California Grade 3 area')
mode.add_argument('--primary-geometry',action='store_true',help='Exercise England Year 4 geometry and California Grade 4 angle measure')
mode.add_argument('--primary-ecosystems',action='store_true',help='Exercise England Year 4 woodland and California Grade 5 garden courses')
mode.add_argument('--primary-data',action='store_true',help='Exercise England Year 4 time graphs and California Grade 3 scaled graphs')
mode.add_argument('--fraction-lines',action='store_true',help='Exercise California Grade 3 fraction number lines')
mode.add_argument('--primary-evidence',action='store_true',help='Exercise England Year 6 and California Grade 4 English evidence review')
mode.add_argument('--algebra',action='store_true',help='Exercise KS3 equations and Grade 8 functions')
mode.add_argument('--upper-maths',action='store_true',help='Exercise GCSE quadratic graphs and California Algebra I growth models')
mode.add_argument('--matter',action='store_true',help='Exercise England Year 5 and California Grade 5 matter review')
mode.add_argument('--secondary-english',action='store_true',help='Exercise England KS3/KS4 and California Grades 7 and 9–10 English')
args = parser.parse_args()
today = datetime(2026,12,16,12,tzinfo=timezone.utc)
day = int(today.timestamp()//86400)
cards = {}
selected = ('england-ks3-computing','us-ks3-computing') if args.computing else ('england-ks4-mathematics','us-ks4-mathematics') if args.survey else ('england-ks3-mathematics','us-ks3-mathematics') if args.scale_rate else (
    'england-ks2-science','us-ks2-science','england-ks3-science','us-ks3-science')
course_file = 'pathways.json'
if args.primary_physical:
    selected = ('england-year4-sound','us-grade4-energy')
    course_file = 'primary-physical.json'
if args.energy:
    selected = ('england-ks4-science','us-ks4-science')
    course_file = 'energy.json'
if args.upper_physical:
    selected = ('england-ks4-circuits','us-hs-momentum')
    course_file = 'upper-physical.json'
if args.reaction_mass:
    selected = ('england-ks4-reaction-mass','us-hs-atom-accounting')
    course_file = 'upper-chemistry.json'
if args.first_science:
    selected = ('england-ks1-science','us-ks1-science')
    course_file = 'primary-foundations.json'
if args.first_maths:
    selected = ('england-year1-measure','us-grade1-length')
    course_file = 'primary-foundations.json'
if args.year3_maths:
    selected = ('england-year3-fractions','us-grade3-area')
    course_file = 'primary-foundations.json'
if args.primary_geometry:
    selected = ('england-year4-shape-properties','us-grade4-angle-measure')
    course_file = 'primary-geometry.json'
if args.primary_ecosystems:
    selected = ('england-year4-woodland-links','us-grade5-ecosystem-matter')
    course_file = 'primary-ecosystems.json'
if args.primary_data:
    selected = ('england-year4-time-graphs','us-grade3-scaled-graphs')
    course_file = 'primary-data.json'
if args.fraction_lines:
    selected = ('us-grade3-fraction-lines',)
    course_file = 'primary-foundations.json'
if args.primary_evidence:
    selected = ('england-year6-evidence','us-grade4-accounts')
if args.matter:
    selected = ('england-year5-mixtures','us-grade5-matter')
if args.algebra:
    selected = ('england-ks3-equations','us-grade8-functions')
if args.upper_maths:
    selected = ('england-ks4-quadratics','us-algebra1-growth')
if args.secondary_english:
    selected = ('england-ks3-english','us-ks3-english','england-ks4-english','us-ks4-english')
count = len(selected)*3
for course in json.loads((root/'courses'/course_file).read_text()):
    if course['id'] in selected:
        for i,lesson in enumerate(course['lessons']):
            review = lesson['review']
            cards[course['id']+'/'+str(i)] = [review,review['alternate'],review['extension']]
assert len(cards)==count
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320,'height':640},offline=True,
                            timezone_id='Europe/London',reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.on('dialog',lambda d:d.accept())
    page.set_default_timeout(5000)
    page.clock.set_fixed_time(today)
    page.goto(args.page.resolve().as_uri())
    def open_reviews():
        if page.is_visible('#welcome-skip'):
            page.click('#welcome-skip')
        page.click('#review-list summary')
    def save():
        page.click('.notebook summary')
        page.click('#save-progress')
        assert 'private observation' not in page.evaluate('JSON.stringify(localStorage)')
    def choose(text):
        page.locator('#review-options').get_by_text(text,exact=True).press('Enter')
    open_reviews()
    page.check('#review-opt-in')
    page.evaluate("keys=>keys.forEach(k=>studioReview.teacherPractice('course/'+k,true))",list(cards))
    assert page.is_hidden('#review-start')
    save()
    schedule = [(1,0,3),(3,None,None),(4,1,7),(11,2,14)] if any((
        args.primary_evidence,args.matter,args.algebra,args.upper_maths,args.upper_physical,args.reaction_mass,args.fraction_lines,
        args.primary_geometry,args.primary_ecosystems,args.primary_data)) else [
        (1,0,1),(2,1,3),(4,None,None),(5,2,7)]
    for offset,variant,gap in schedule:
        page.clock.set_fixed_time(today+timedelta(days=offset))
        page.reload()
        open_reviews()
        if variant is None:
            assert page.is_hidden('#review-start')
            continue
        pending = {group[variant]['prompt']:key for key,group in cards.items()}
        assert len(pending)==count
        while pending:
            page.click('#review-start')
            prompt = page.inner_text('#review-prompt')
            key = pending.pop(prompt)
            card = cards[key][variant]
            written = card.get('readQuantities') or (
                variant==0 and not ((args.secondary_english or args.first_maths or args.year3_maths) and key.startswith('us-')))
            if written:
                page.check('#review-first')
            choose(card['answer'])
            try_example = variant==0 and 'example' in card and not args.upper_physical
            if try_example:
                if written:
                    page.fill('#review-writing','private observation')
                page.click('#review-example')
                choose(card['example']['answer'])
            if written:
                if try_example:
                    assert page.input_value('#review-writing')=='private observation'
                reason = card['reasoning']
                page.fill('#review-writing',reason['wording']['answer'][0] if card.get('readQuantities') else reason['answer'])
                page.click('#review-explain button[type=submit]')
            else:
                choose(card['reasoning']['answer'])
            assert card['explanation'] in page.inner_text('#review-feedback')
            row = page.evaluate('k=>studioReview.snapshot().records[k]',key)
            assert row['due']==day+offset+gap and row['gap']==gap and row.get('variant',0)==(variant+1)%3,(key,row)
        assert page.is_hidden('#review-start')
        save()
        print('Day',offset,'verified',count,'questions and a gap of',gap,flush=True)
    if args.upper_physical:
        page.clock.set_fixed_time(today+timedelta(days=30))
        page.reload()
        draft = page.locator('#review-writing')
        clue = page.locator('#review-clue')
        example_button = page.locator('#review-example')
        teachers = page.locator('#teachers [data-teacher]').evaluate_all('buttons=>buttons.map(button=>button.dataset.teacher)')
        assert len(teachers) == 8
        tested = 0
        for key,group in cards.items():
            for variant,card in enumerate(group):
                teacher = teachers[tested % len(teachers)]
                page.locator('#choose-teacher').press('Enter')
                page.locator(f'#teachers [data-teacher={teacher}]').press('Enter')
                page.evaluate('records=>studioReview.restore({version:1,records})',
                              {key:{'due':day+30,'gap':7,'variant':variant}})
                if not page.locator('#review-list').evaluate('list=>list.open'):
                    open_reviews()
                page.locator('#review-start').press('Enter')
                page.check('#review-first')
                choose(card['answer'])
                draft.fill('private observation')
                example = card['example']
                example_button.press('Enter')
                assert clue.evaluate('element=>element===document.activeElement')
                assert clue.inner_text() == teacher+' · Different example. '+example['prompt']
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert card['explanation'] not in clue.inner_text()
                supported = page.evaluate('studioReview.snapshot()')
                row = supported['records'][key]
                assert row == {'due':day+31,'gap':1,**({'variant':variant+1} if variant<2 else {})}
                selected = [example['answer'],example['alternative'],"I’m not sure. Show me why."][variant]
                choose(selected)
                branch = [example['confirm'],example['retry'],'Let’s work it out.'][variant]
                assert branch in clue.inner_text() and example['explain'] in clue.inner_text()
                assert card['explanation'] not in clue.inner_text() and not page.inner_text('#review-feedback')
                assert draft.input_value() == 'private observation' and draft.is_visible()
                assert example_button.is_hidden() and page.evaluate('studioReview.snapshot()') == supported
                draft.fill(card['reasoning']['answer'])
                page.locator('#review-explain button[type=submit]').press('Enter')
                feedback = page.inner_text('#review-feedback')
                assert card['explanation'] in feedback and 'tomorrow' in feedback
                assert draft.input_value() == '' and page.evaluate('studioReview.snapshot()') == supported
                tested += 1
        assert tested == 18
        save()
        page.clock.set_fixed_time(today+timedelta(days=31))
        page.reload()
        open_reviews()
        page.locator('#review-start').press('Enter')
        assert page.inner_text('#review-prompt') == cards[key][0]['prompt']
        assert draft.input_value() == ''
        print(tested,'guided examples across all eight teachers restored the draft and recorded support once.',flush=True)
    if args.primary_geometry or args.primary_data:
        page.clock.set_fixed_time(today+timedelta(days=30))
        page.reload()
        open_reviews()
        draft = page.locator('#review-writing')
        check_reason = page.locator('#review-explain button[type=submit]')
        compare = page.locator('#review-compare')
        edit_reason = page.locator('#review-edit-reason')
        options = page.locator('#review-options button')
        tested = 0
        for key,group in cards.items():
            for variant,card in enumerate(group):
                page.evaluate('records=>studioReview.restore({version:1,records})',
                              {key:{'due':day+30,'gap':7,'variant':variant}})
                open_reviews()
                page.locator('#review-start').press('Enter')
                page.check('#review-first')
                choose(card['answer'])
                initial = page.evaluate('studioReview.snapshot()')
                reason = card['reasoning']
                wrong_reason = reason['wording']['alternative'][1]
                if args.primary_data:
                    for uncommitted in ['Maybe '+wrong_reason,
                                        reason['wording']['answer'][1]+' or '+wrong_reason]:
                        draft.fill(uncommitted)
                        check_reason.press('Enter')
                        assert 'I couldn’t check those words.' in page.inner_text('#review-clue')
                        assert draft.input_value() == uncommitted
                        assert page.evaluate('studioReview.snapshot()') == initial
                        assert not page.inner_text('#review-feedback')
                draft.fill(wrong_reason+'?')
                check_reason.press('Enter')
                assert 'That sounds like a question.' in page.inner_text('#review-clue')
                assert page.evaluate('studioReview.snapshot()') == initial
                assert not page.inner_text('#review-feedback')
                compare.press('Enter')
                sequence = options.evaluate_all("items => items.map(item => item.getAttribute('aria-label'))")
                assert len(sequence) == 3
                edit_reason.press('Enter')
                assert draft.input_value() == wrong_reason+'?' and draft.evaluate('el => el === document.activeElement')
                compare.press('Enter')
                assert options.evaluate_all("items => items.map(item => item.getAttribute('aria-label'))") == sequence
                edit_reason.press('Enter')
                draft.fill(wrong_reason)
                check_reason.press('Enter')
                assert reason['probe'] in page.inner_text('#review-clue')
                assert draft.input_value() == wrong_reason
                assert not page.inner_text('#review-feedback')
                supported = page.evaluate('studioReview.snapshot()')
                row = supported['records'][key]
                assert row['due'] == day+31 and row['gap'] == 1 and row.get('variant',0) == (variant+1)%3
                compare.press('Enter')
                edit_reason.press('Enter')
                assert draft.input_value() == wrong_reason and reason['probe'] in page.inner_text('#review-clue')
                assert page.evaluate('studioReview.snapshot()') == supported
                draft.fill(reason['wording']['answer'][2])
                check_reason.press('Enter')
                assert card['explanation'] in page.inner_text('#review-feedback')
                assert 'tomorrow' in page.inner_text('#review-feedback')
                assert page.evaluate('studioReview.snapshot()') == supported and draft.input_value() == ''
                tested += 1
        print(tested,'supported reviews preserved their drafts and choice order and rotated once.',flush=True)
        save()
        assert wrong_reason not in page.evaluate('JSON.stringify(localStorage)')
        page.clock.set_fixed_time(today+timedelta(days=31))
        page.reload()
        open_reviews()
        page.locator('#review-start').press('Enter')
        assert page.inner_text('#review-prompt') == group[0]['prompt']
        assert draft.input_value() == ''
    if args.upper_maths:
        keys = ['england-ks4-quadratics/2','us-algebra1-growth/1']
        page.clock.set_fixed_time(today+timedelta(days=30))
        page.reload()
        open_reviews()
        page.evaluate('records=>studioReview.restore({version:1,records})',
                      {key:{'due':day+30,'gap':7,'variant':2} for key in keys})
        save()
        page.reload()
        open_reviews()
        pending = {cards[key][2]['prompt']:key for key in keys}
        while pending:
            page.click('#review-start')
            key = pending.pop(page.inner_text('#review-prompt'))
            card = cards[key][2]
            wrong = card['alternatives'][0]
            page.check('#review-first')
            choose(wrong)
            assert card['choiceHints'][wrong] in page.inner_text('#review-clue')
            assert card['explanation'] not in page.inner_text('#review-clue')
            assert not page.inner_text('#review-feedback')
            expected = {'due':day+31,'gap':1}
            assert page.evaluate('k=>studioReview.snapshot().records[k]',key) == expected
            choose(card['answer'])
            wrong_reason = card['reasoning']['alternative']
            page.fill('#review-writing',wrong_reason)
            page.click('#review-explain button[type=submit]')
            assert page.input_value('#review-writing') == wrong_reason
            assert not page.inner_text('#review-feedback')
            assert page.evaluate('k=>studioReview.snapshot().records[k]',key) == expected
            page.fill('#review-writing',card['reasoning']['wording']['answer'][1])
            page.click('#review-explain button[type=submit]')
            assert card['explanation'] in page.inner_text('#review-feedback')
            assert 'tomorrow' in page.inner_text('#review-feedback')
            assert page.evaluate('k=>studioReview.snapshot().records[k]',key) == expected
        save()
        page.clock.set_fixed_time(today+timedelta(days=31))
        page.reload()
        open_reviews()
        page.click('#review-start')
        assert page.inner_text('#review-prompt') in {cards[key][0]['prompt'] for key in keys}
        print('Both supported reviews kept the original reasoning draft and rotated once for tomorrow.',flush=True)
    page.uncheck('#review-opt-in')
    page.reload()
    assert page.evaluate('studioReview.snapshot()') is None
    assert 'reviews' not in page.evaluate('JSON.parse(localStorage.getItem("open-lesson-studio.progress.v1")).library')
    assert not errors,errors
    browser.close()
