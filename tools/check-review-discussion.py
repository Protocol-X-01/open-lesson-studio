"""Offline clarification with synthetic drafts. Optional loopback AI and race checks."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--port',type=int)
parser.add_argument('--playback',action='store_true',help='Check local speech after declining the suggestion')
args = parser.parse_args()
if args.playback and not args.port:parser.error('--playback requires --port')
origin = f'http://127.0.0.1:{args.port}' if args.port else args.page.resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=not args.port,viewport={'width':320,'height':640},reduced_motion='reduce')
    errors, posts = [],[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def observe(r):
        if not args.port and r.url.startswith('http'):
            errors.append(r.url)
        if r.method=='POST':
            posts.append((r.url,r.post_data_json))
    page.on('request',observe)
    page.goto(origin)
    page.click('#welcome-skip')
    count = page.evaluate("""()=>{
      const get=id=>document.getElementById(id), plan=studioReview, field=get('review-writing');
      let count=0;
      for(const course of schoolLibrary.courses) for(const [i,{review:r}] of course.lessons.entries()){
        if(!r?.clarify)continue;
        const key=course.id+'/'+i;
        for(const [variant,card] of [r,r.alternate,r.extension].entries()) for(const idea of card.clarify??r.clarify){
          const check=(ok,msg)=>{if(!ok)throw Error([key,variant,msg].join(' '))};
          plan.restore({version:1,records:{[key]:{due:1,gap:3,variant}}});
          const before=JSON.stringify(plan.snapshot());
          get('review-list').open=true;
          get('review-start').click();
          get('review-first').click();
          [...get('review-options').children].find(b=>b.textContent===card.answer).click();
          for(const question of [idea.ask,idea.follow,'Try a different example']){
            field.value='I was thinking about '+idea.terms[0];
            field.dispatchEvent(new Event('input',{bubbles:true}));
            get('review-explain').requestSubmit();
            check(get('review-clue').textContent.includes(question),'question');
            check(document.activeElement===get('review-clue')&&field.value.startsWith('I was'),'draft');
            check(!get('review-options').childElementCount&&!get('review-feedback').textContent,'graded');
            check(before===JSON.stringify(plan.snapshot()),'changed interval');
            check(get('review-local').hidden&&get('review-topics').children.length===2,'unexpected model');
            check(document.body.scrollWidth<=innerWidth,'overflow');
          }
          const other=(card.clarify??r.clarify).find(t=>t!==idea);
          [...get('review-topics').children].find(b=>b.textContent===other.label).click();
          check(get('review-clue').textContent.includes(other.ask),'manual switch');
          field.value=card.reasoning.answer;
          field.dispatchEvent(new Event('input',{bubbles:true}));
          get('review-explain').requestSubmit();
          check(plan.snapshot().records[key].gap===7&&get('review-discuss').hidden,'correction');
          count++;
        }
      }
      return count;
    }""")
    assert count==216 and not posts and not errors,(count,posts,errors)
    print(count,'three-turn topics, manual switches and independent completions passed',flush=True)
    def start(key,answer,reason,variant=0):
        saved = dict(version=1,records={key:dict(gap=3,due=1)})
        if variant:
            saved['records'][key]['variant']=variant
        page.evaluate('s=>studioReview.restore(s)',saved)
        page.click('#review-list summary')
        page.click('#review-start')
        page.check('#review-first')
        page.locator('#review-options').get_by_text(answer,exact=True).click()
        page.fill('#review-writing',reason)
        page.click('#review-explain button[type=submit]')
        assert page.evaluate('studioReview.snapshot()')==saved
        return saved
    start('england-ks2-mathematics/0','9:08 pm','The little numbers after the dots are still eight')
    assert 'after the dots' in page.inner_text('#review-clue')
    page.keyboard.press('Tab')
    assert page.locator('#review-writing:focus').count()
    page.fill('#review-writing','minutes')
    page.click('#review-explain button[type=submit]')
    assert 'two ways' in page.inner_text('#review-clue')
    assert not posts
    for root in ['How does a violin make sound?', 'Why do puddles dry up?',
                 'Why does a pencil look bent in water?', 'How does a magnet attract a paper clip?',
                 'How do clouds form over mountains?', 'What causes thunder?', 'Why do leaves turn yellow?']:
        key='england-ks2-mathematics/0'
        saved=start(key,'9:08 pm',root)
        assert page.is_hidden('#review-local') and page.is_hidden('#review-discuss')
        page.locator('#review-inquiry button').first.press('Enter',timeout=3000)
        entry=page.evaluate('q=>scienceReply.lookup(q)',root)
        assert entry['text'] in page.inner_text('#review-clue')
        assert page.locator('#review-inquiry button').all_text_contents()==entry['questions']+['Say it simply','Back to my reason']
        helped=page.evaluate('studioReview.snapshot()')
        assert helped['records'][key]['gap']==1
        page.locator('#review-inquiry button').first.press('Enter')
        page.locator('#review-inquiry button').last.press('Enter')
        assert page.input_value('#review-writing')==root and page.evaluate('studioReview.snapshot()')==helped
        assert page.is_hidden('#review-inquiry') and not page.inner_text('#review-feedback')
    print('All seven existing science conversations opened and returned to a maths draft.',flush=True)
    original='My sketch shows two clocks'
    saved=start('england-ks2-mathematics/0','9:08 pm',original)
    page.click('#review-ask')
    assert page.is_hidden('#review-explain') and page.is_hidden('#review-local')
    def reply(text,expected):
        page.fill('#review-reply',text)
        page.click('#review-dialogue button[type=submit]')
        clue=page.inner_text('#review-clue')
        assert expected in clue,(text,clue)
        assert page.input_value('#review-writing')==original
        assert not page.inner_text('#review-feedback') and not page.input_value('#review-reply')
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.fill('#review-reply','unfamiliar question')
    page.click('#review-dialogue button[type=submit]')
    assert 'What causes thunder?' in page.inner_text('#review-reply-note')
    assert page.evaluate('studioReview.snapshot()')==saved
    reply('Can a sundial work at night?', 'counts as help')
    assert page.evaluate('studioReview.snapshot()')==saved
    page.click('#review-inquiry button:first-child')
    helped=page.evaluate('studioReview.snapshot()')
    assert helped['records']['england-ks2-mathematics/0']['gap']==1
    reply('Can you help me?', 'moving the lamp')
    reply('More detail', 'solar time')
    reply('Say it simply', 'moving the lamp')
    reply('What about moonlight?', 'Bright moonlight')
    reply('Yes','incoming moonlight')
    reply('No','orbit around Earth')
    reply('I don’t understand', 'Tomorrow night')
    reply('What about a torch?', 'pencil')
    reply('I think it stays put', 'blocked light')
    reply('It switches sides', 'shadow switches sides')
    reply('Test my idea','Which way')
    assert page.is_hidden('#review-step') and page.is_hidden('#review-prompt')
    assert page.inner_text('#review-science-title')=='A sundial after dark'
    reply('Repeat the choices','Which way')
    before=page.inner_text('#review-clue')
    for text in ['East?', 'I want to talk about music', 'East or West', 'not east']:
        page.fill('#review-reply',text)
        page.click('#review-dialogue button[type=submit]')
        assert page.input_value('#review-reply')==text and page.inner_text('#review-clue')==before
        notice = page.inner_text('#review-reply-note')
        assert 'couldn’t match' in notice
        first,second = page.locator('#review-inquiry button').all_text_contents()[:2]
        assert f'“first” for “{first}” or “second” for “{second}”' in notice
        assert page.evaluate('studioReview.snapshot()')==helped
    reply('West','Trace the light')
    reply('Another way','Predict what you would see')
    reply('Check my reasoning','Which patch')
    reply('I need a clue','Which patch')
    page.fill('#review-reply','I’m confused')
    page.click('#review-dialogue button[type=submit]')
    assert 'Here are the choices again' in page.inner_text('#review-reply-note')
    assert page.evaluate('studioReview.snapshot()')==helped
    reply('option one','just east of the post')
    reply('What causes thunder?', 'hot air')
    assert page.evaluate('studioReview.snapshot()')==helped
    page.fill('#review-reply','private reply')
    page.click('#review-inquiry button:last-child')
    assert page.input_value('#review-writing')==original and not page.input_value('#review-reply')
    assert page.is_visible('#review-step') and page.is_visible('#review-prompt')
    assert page.is_hidden('#review-science-title')
    assert page.locator('#review-writing:focus').count()
    page.click('#review-ask')
    page.fill('#review-reply','private reply')
    page.evaluate('studioReview.restore(null)')
    assert not page.input_value('#review-reply') and not page.input_value('#review-writing')
    assert page.is_hidden('#review-dialogue')
    print('Typed follow-ups, uncertain responses, teacher hint, topic switch and draft isolation passed.',flush=True)
    if not args.port:
        teachers=page.locator('#teachers [data-teacher]').evaluate_all('els=>els.map(b=>b.dataset.teacher)')
        hints=set()
        for index,name in enumerate(teachers[1:]+teachers[:1]):
            start('england-ks2-mathematics/0','9:08 pm',original)
            page.click('#review-ask')
            reply('Can a sundial work at night?', 'counts as help')
            page.click('#review-inquiry button:first-child')
            reply('What about a torch?', 'pencil')
            reply('Test my idea', 'Which way')
            page.click('#choose-teacher')
            page.click(f'#teachers [data-teacher="{name}"]')
            if index%2:
                reply('Another way',name+' · ')
            else:
                page.locator('#review-inquiry').get_by_text('Another way',exact=True).click()
            clue=page.inner_text('#review-clue')
            assert clue.startswith(name+' · ') and 'Which way' in clue,clue
            hints.add(clue.split(' · ',1)[1])
            reply('East','just east of the post')
            page.click('#review-inquiry button:last-child')
            assert page.input_value('#review-writing')==original
        assert len(hints)==8
        print('All eight teachers supplied distinct hints after mid-conversation switches.',flush=True)
    question='Can a sundial work at night?'
    key='england-ks3-science/0'
    saved=start(key,'Same length',question,2)
    def choose(label):
        control=page.locator('#review-inquiry').get_by_text(label,exact=True)
        control.press('Enter',timeout=3000)
        assert not page.inner_text('#review-feedback')
        assert page.input_value('#review-writing')==question
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
    assert page.is_hidden('#review-discuss')
    assert 'direct sunlight' not in page.inner_text('#review-clue')
    choose('Back to my reason')
    assert page.locator('#review-writing:focus').count() and page.evaluate('studioReview.snapshot()')==saved
    page.click('#review-explain button[type=submit]')
    choose('Explore “A sundial after dark”')
    assert 'direct sunlight' in page.inner_text('#review-clue')
    helped=page.evaluate('studioReview.snapshot()')
    assert helped['records'][key]['gap']==1 and helped['records'][key]['due']>1
    for label in ['Could I use a lamp?','Give me choices','It would stay on the same side']:
        choose(label)
    assert 'shadow switches sides' in page.inner_text('#review-clue')
    for label in ['Test my idea','Another way','Check my reasoning','A patch just beyond the post in line with the lamp']:
        choose(label)
    assert 'just east' in page.inner_text('#review-clue')
    choose('What about moonlight?')
    choose('Test my idea')
    choose('Yes')
    assert 'Cover the clock' in page.inner_text('#review-clue')
    choose('No')
    assert 'two different marks' in page.inner_text('#review-clue')
    choose('Back to my reason')
    assert page.evaluate('studioReview.snapshot()')==helped
    page.click('#review-explain button[type=submit]')
    choose('Explore “A sundial after dark”')
    choose('Back to my reason')
    page.fill('#review-writing','an edit')
    assert page.is_hidden('#review-inquiry') and page.is_hidden('#review-clue')
    start(key,'Same length','How would the clock change if we moved west',2)
    assert 'predict' in page.inner_text('#review-clue') and page.is_hidden('#review-local')
    assert page.locator('#review-topics button').count()==2
    start(key,'Same length',question,2)
    page.evaluate('studioReview.restore(null)')
    assert not page.input_value('#review-writing') and not page.locator('#review-inquiry button').count()
    assert not posts and not errors,(posts,errors)
    print('Sundial, lamp, moonlight, support interval, draft, keyboard and reset passed without sending a draft.',flush=True)
    if args.port:
        key,reason='england-ks1-mathematics/0','I am looking for the amount I lack.'
        saved=start(key,'20p',reason)
        page.wait_for_selector('#review-suggest')
        assert not posts
        page.click('#review-suggest')
        page.wait_for_selector('#review-local',state='hidden',timeout=26000)
        clue=page.inner_text('#review-clue')
        assert 'Money still needed' in clue and 'local AI' in clue and 'next coin' not in clue,clue
        assert page.inner_text('#review-reflect')=='Neither topic fits'
        assert not page.locator('#review-options button').count()
        assert posts==[(origin+'/api/review-focus',dict(subject='course/'+key,reason=reason))]
        assert page.input_value('#review-writing')==reason and page.evaluate('studioReview.snapshot()')==saved
        assert not page.inner_text('#review-feedback')
        print(clue,flush=True)
        page.locator('#review-topics button').get_by_text('Money still needed',exact=True).press('Enter')
        assert 'next coin' in page.inner_text('#review-clue')
        assert page.evaluate('studioReview.snapshot()')==saved
        # The earlier Qwen run suggested a layer of cubes for this unrelated sentence.
        # A different model can abstain. Neither outcome should show the question.
        off='I made my bed.'
        off_saved=start('us-ks2-mathematics/1','54 cubic inches',off)
        page.click('#review-suggest')
        page.wait_for_selector('#review-local',state='hidden',timeout=26000)
        clue=page.inner_text('#review-clue')
        print('Unrelated reply:',clue,flush=True)
        assert 'lift out' not in clue and 'from the side' not in clue
        page.locator('#review-reflect').press('Enter')
        assert 'first guess' in page.inner_text('#review-clue')
        assert page.input_value('#review-writing')==off and page.evaluate('studioReview.snapshot()')==off_saved
        assert not page.inner_text('#review-feedback') and page.is_hidden('#review-discuss')
        assert len(posts)==2
        if args.playback:
            for mode in ['individual','partner']:
                if mode=='partner':page.click('#review-reflect')
                lines=[page.inner_text('#review-'+field) for field in ['prompt','step','clue']]
                before=len(posts)
                page.click('[data-read-lesson=recall]')
                page.wait_for_function("document.getElementById('recall-speech-status').textContent==='Finished reading.'",timeout=120000)
                assert [url for url,_ in posts[before:]]==[origin+'/api/speech/speak']*3
                assert [data['text'] for _,data in posts[before:]]==lines
                assert all(off not in line for line in lines)
                assert page.input_value('#review-writing')==off and page.evaluate('studioReview.snapshot()')==off_saved
                print(mode,'playback completed without the draft or model topic',flush=True)
        # Exercise the second card. Only the typed draft and routing fields
        # may leave the browser after the learner explicitly asks for a topic.
        science_key = 'us-ks3-science/0'
        draft = 'I checked if any ground was missing.'
        before = len(posts)
        science_saved = start(science_key,'Survey the bank again at the same water level',draft,1)
        page.wait_for_selector('#review-suggest')
        assert len(posts)==before
        page.click('#review-suggest')
        page.wait_for_selector('#review-local',state='hidden',timeout=26000)
        assert posts[before:]==[(origin+'/api/review-focus',dict(subject='course/'+science_key,reason=draft,variant=1))]
        clue = page.inner_text('#review-clue')
        assert 'local AI suggested' in clue and 'The land edge' in clue and 'soil ended' not in clue,clue
        assert page.evaluate('studioReview.snapshot()')==science_saved
        page.locator('#review-topics button').get_by_text('Water height',exact=True).click()
        assert 'high river' in page.inner_text('#review-clue')
        assert not page.inner_text('#review-feedback') and page.input_value('#review-writing')==draft
        assert page.evaluate('studioReview.snapshot()')==science_saved
        print('Science variant suggestion, explicit override and original draft passed.',flush=True)
        # Hold only the subsequent requests to force stale responses after each action.
        held=[]
        page.route('**/api/review-focus',lambda route:held.append(route))
        for n,action in enumerate(['stop','edit','reset','compare','manual','reflect','example','inquiry']):
            start(key,'20p',reason)
            page.click('#review-suggest')
            page.wait_for_selector('#review-stop')
            for _ in range(50):
                if len(held)>n:break
                page.wait_for_timeout(20)
            assert len(held)==n+1
            if action=='stop':page.click('#review-stop')
            if action=='edit':page.fill('#review-writing','new private explanation')
            if action=='reset':page.evaluate('studioReview.restore(null)')
            if action=='compare':page.click('#review-compare')
            if action=='reflect':page.click('#review-reflect')
            if action=='manual':page.click('#review-topics button:first-child')
            if action=='example':page.click('#review-example')
            if action=='inquiry':
                page.click('#review-ask')
                page.fill('#review-reply','a private follow-up')
            held[-1].fulfill(json={'focus':'B'})
            page.wait_for_timeout(100)
            assert 'next coin' not in page.inner_text('#review-clue')
            assert 'local AI suggested' not in page.inner_text('#review-clue')
            assert page.inner_text('#review-reflect')!='Neither topic fits'
            if action=='inquiry':
                assert page.input_value('#review-reply')=='a private follow-up'
                assert page.input_value('#review-writing')==reason and page.evaluate('studioReview.snapshot()')==saved
                assert 'Ask a science question' in page.inner_text('#review-clue')
            elif action=='reset':
                assert not page.input_value('#review-writing') and page.evaluate('studioReview.snapshot()') is None
            elif action=='example':
                assert 'brings you to 7p' in page.inner_text('#review-clue')
                assert page.evaluate('studioReview.snapshot()')['records'][key]['gap']==1
            else:
                assert page.evaluate('studioReview.snapshot()')==saved
        print('Stop, inquiry, example, edit, notebook reset, comparison, reflection and manual topic blocked stale suggestions.')
        page.unroute('**/api/review-focus')
        page.route('**/api/review-focus',lambda route:route.fulfill(json={'focus':'B'}))
        for action in ['edit','switch','reset','reject']:
            start(key,'20p',reason)
            page.click('#review-suggest')
            page.wait_for_function("document.querySelector('#review-clue').textContent.includes('local AI suggested')")
            assert 'next coin' not in page.inner_text('#review-clue')
            if action=='edit':page.fill('#review-writing','Another thought')
            if action=='switch':
                page.click('#review-topics button:first-child')
                assert 'in your hand' in page.inner_text('#review-clue')
            if action=='reset':page.evaluate('studioReview.restore(null)')
            if action=='reject':
                page.click('#review-reflect')
                assert 'first guess' in page.inner_text('#review-clue')
            assert 'local AI suggested' not in page.inner_text('#review-clue')
            assert 'next coin' not in page.inner_text('#review-clue')
            if action!='reset':assert page.evaluate('studioReview.snapshot()')==saved
        print('Editing, overriding, resetting and rejecting a displayed suggestion passed.')
    assert not errors,errors
    browser.close()
