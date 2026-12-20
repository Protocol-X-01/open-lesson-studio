"""Check offline teaching, narration, transfer and AI claims in science."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
group = parser.add_mutually_exclusive_group()
group.add_argument('--primary', action='store_true', help='Check the Year 4 and Grade 4 units')
group.add_argument('--first-science', action='store_true', help='Check England Year 1 plants and California Grade 1 design')
group.add_argument('--upper-physical', action='store_true', help='Check England circuits and California momentum')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce',viewport={'width':320,'height':640})
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.on('request',lambda request: errors.append(request.url) if request.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    keys = (['england-year4-sound','us-grade4-energy'] if args.primary else
            ['england-ks4-science','us-ks4-science'])
    if args.upper_physical:
        keys = ['england-ks4-circuits','us-hs-momentum']
        page.evaluate("""() => {
          window.practicalSpeech = [];
          Object.defineProperty(window,'speechSynthesis',{value:{
            getVoices:()=>[{localService:true,lang:'en-GB'}],
            addEventListener(){},removeEventListener(){},cancel(){},
            speak(part){practicalSpeech.push(part.text);part.onend();}
          }});
          window.SpeechSynthesisUtterance = class {constructor(text){this.text=text;}};
        }""")
        for region,year,key in zip(('england','us'),('Key Stage 4','High school'),keys,strict=True):
            page.select_option('#course-path',region)
            page.select_option('#course-stage',label=year)
            page.select_option('#course-subject','Science')
            assert page.locator('#course-picker').is_visible()
            page.select_option('#course-picker',key)
            assert page.locator('#course-steps button').count()==3
            page.locator('#course-steps button').nth(2).press('Enter')
            practical = page.locator('#course-practical')
            practical.locator(':scope > summary').press('Enter')
            table = practical.locator('.practical-table')
            assert table.get_by_role('rowheader').count()==4
            columns = 3 if region=='england' else 4
            assert table.locator('tbody td').all_text_contents()==['']*(columns*4)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            check = page.locator('#course-practical-check')
            worked = check.locator('p').all_text_contents()
            assert len(worked)==3 and not check.locator('p').first.is_visible()
            comparison = 'comparison bound is 0.04 amperes' if region=='england' else 'minus 0.50 and minus 0.45'
            practical.get_by_role('button',name='Hear the investigation').press('Enter')
            spoken = page.evaluate("practicalSpeech.splice(0).join(' ')")
            assert spoken and comparison not in spoken
            check.locator('summary').press('Enter')
            assert check.locator('p').first.is_visible()
            check.get_by_role('button',name='Hear the worked comparison').press('Enter')
            assert comparison in page.evaluate("practicalSpeech.splice(0).join(' ')")
            page.locator('#course-steps button').first.press('Enter')
            assert not practical.is_visible()
            page.locator('#course-steps button').nth(2).press('Enter')
            practical.locator(':scope > summary').press('Enter')
            assert not check.locator('p').first.is_visible()
            page.evaluate('window.print=()=>{}')
            page.locator('#print-course').press('Enter')
            print_table = page.locator('#print-sheet .worksheet .practical-table')
            assert print_table.locator('tbody td').all_text_contents()==['']*(columns*4)
            page.evaluate("dispatchEvent(new Event('afterprint'))")
    if args.primary or args.first_science:
        units = [
            ('england','Year 4',1,2), ('us','Grade 4',1,2)
        ] if args.primary else [
            ('england','Year 1',2,2), ('us','Grade 1',1,4)
        ]
        if args.first_science:
            keys = ['england-ks1-science','us-ks1-science']
        for key,(path,year,step,rows) in zip(keys,units,strict=True):
            page.select_option('#course-path',path)
            if args.first_science:
                assert page.locator('#course-stage option[value=ks1]').inner_text() == (
                    'Year 2' if path=='england' else 'Grade 2')
            page.select_option('#course-stage',label=year)
            page.select_option('#course-subject','Science')
            assert page.input_value('#course-picker')==key
            page.locator('#course-steps button').nth(step).press('Enter')
            practical = page.locator('#course-practical')
            practical.locator(':scope > summary').press('Enter')
            assert practical.get_by_role('rowheader').count()==rows
            assert practical.locator('tbody td').all_text_contents()==['']*(2*rows)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.evaluate('window.print=()=>{}')
            page.click('#print-course')
            sheet = page.locator('#print-sheet .worksheet .practical-table')
            assert sheet.locator('tbody td').all_text_contents()==['']*(2*rows)
            page.evaluate("dispatchEvent(new Event('afterprint'))")
    for course in keys:
        for step in range(3):
            page.evaluate('([id,i])=>studioLibrary.openCourse(schoolLibrary.courses.find(c=>c.id===id),i)',[course,step])
            page.click('[data-read-lesson="course"]')
            page.wait_for_function("document.querySelector('#course-speech-status').textContent.includes('Playing the lesson recording')")
            page.click('[data-read-lesson="course"]')
    count = page.evaluate("""async keys=>{
      const get=id=>document.getElementById(id);
      const board=()=>get('tutor-answer').textContent;
      const tables=()=>get('teacher-figure').querySelectorAll('table');
      const spoken=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent).join('|');
      const choose=text=>[...get('teacher-decisions').children].find(b=>b.textContent===text).click();
      const ask=async text=>{get('tutor-question').value=text;get('tutor-form').requestSubmit();await Promise.resolve()};
      const teachers=[...document.querySelectorAll('#teachers [data-teacher]')];
      let count=0;
      for(const teacher of teachers){
        get('choose-teacher').click();
        teacher.click();
        for(const course of schoolLibrary.courses.filter(c=>keys.includes(c.id))) for(const [i,lesson] of course.lessons.entries()){
          const {coach}=lesson;
          const claim=coach.discussion.test;
          const check=(ok,msg)=>{if(!ok)throw Error([course.id,i,teacher.dataset.teacher,msg,board()].join(' / '));};
          studioReview.restore({version:1,records:{}});
          const record=()=>studioReview.snapshot().records[course.id+'/'+i];
          studioLibrary.openCourse(course,i);
          get('course-discuss').click();
          check(get('teacher-name').textContent.trim()===teacher.dataset.teacher,'teacher');
          const spec=coach.concept.variation;
          choose('Check my method');
          for(const [j,inquiry] of (lesson.inquiries||[]).entries()){
            const earlier=spoken();
            check(studioReplyDraft('Can you show me another way?')?.request!=='Explore this idea','unbound follow-up');
            check(studioReplyDraft(inquiry.questions[1])?.request==='Explore this idea','question preview');
            check(board()===coach.method.prompt&&!record(),'preview changed method');
            for(const question of inquiry.questions){
              await ask(question);
              check(board()===inquiry.first&&!record(),'grounded question');
              await ask('Can you show me another way?');
              if(inquiry.approaches){
                const active=teacher.dataset.teacher;
                check(board()===inquiry.approaches[active]&&!record(),'teacher approach');
                const compare=[...get('teacher-decisions').children].find(b=>b.textContent.startsWith('Compare with '));
                compare.click();
                const speakers=[...get('tutor-answer').querySelectorAll('[data-approach-speaker]')];
                check(speakers.length===2 && speakers[0].dataset.approachSpeaker===active,'comparison order');
                for(const speaker of speakers){
                  const name=speaker.dataset.approachSpeaker;
                  check(speaker.textContent.includes(inquiry.approaches[name]) &&
                    speaker.dataset.recording===('c__'+course.id+'__'+i+'__approach_'+j+'_'+name.toLowerCase()),
                    'recorded approach');
                }
                choose('Back to the explanation');
                await ask('Can you show me another way?');
              }
              check(board()===inquiry.again&&!record(),'grounded follow-up');
            }
            if(inquiry.practice){
              const examples=course.path==='england' ?
                [['0.14 A','zero point two eight amps'],['0.02 A','.03A']] :
                [['0.03 kg·m/s','point three zero kilogram metres per second'],['0.08 kg m/s','zero point one six kg m/s']];
              choose('Try it with numbers');
              for(const [n,practice] of inquiry.practice.entries()){
                check(board().endsWith(practice.prompt)&&!board().includes(practice.worked),'practice offered before working');
                const [wrong,right]=examples[n];
                await ask(wrong);
                const retry=board();
                check(Object.values(practice.retry).some(clue=>retry===clue+' '+practice.prompt) &&
                  !retry.includes(practice.worked)&&!record(),'misconception clue while answer remains open');
                studioReplyDraft(right);
                check(board()===retry&&!record(),'speech preview advanced the practice');
                await ask(right);
                check(board()===practice.worked+(inquiry.practice[n+1] ? ' '+inquiry.practice[n+1].prompt : '') &&
                  !board().includes(coach.worked)&&!record(),'accepted calculation changed the original activity');
              }
            }
            if(j===0){
              check(studioReplyDraft('Back to my question')?.request==='Back to my question','return preview');
              await ask('Back to my question');
            } else choose('Back to my question');
            check(board()===coach.method.prompt && spoken()===earlier && !record(),'lost original choices');
          }
          if(spec){
            const task=studioWrittenReply.variation(coach,spec.example);
            const methodOrder=spoken();
            check(!studioReplyDraft('What about ten?')?.request,'bare change before example');
            check(studioPanelPreview(spec.example)?.includes(task.prompt),'spoken preview');
            await ask(spec.example);
            const predictionOrder=spoken();
            check(board()===task.prompt && tables().length===0 && !record(),'early data');
            await ask(task.answer+'?');
            check(tables().length===0 && spoken()===predictionOrder,'question revealed data');
            choose(task.alternative);
            check(board().includes(task.clue) && tables().length===0 && spoken()===predictionOrder,'early result');
            await ask(task.answer);
            check(board().includes(task.reason) && tables().length===1,'missing result table');
            const table=tables()[0];
            check(table.caption.textContent===task.table.caption,'caption');
            check([...table.tHead.rows[0].cells].every(th=>th.scope==='col'),'headers');
            check(JSON.stringify([...table.tBodies[0].rows].map(r=>[...r.cells].map(c=>c.textContent)))===
                  JSON.stringify(task.table.rows.map(row=>row.map(String))),'table values');
            if(teacher===teachers[0]){
              for(let n=2;n<=20;n++){
                await ask('What about '+n+'?');
                check(tables().length===0,'stale table');
                const next=studioWrittenReply.variation(coach,'What about '+n+'?',true);
                check(board()===next.prompt,'changed prompt');
                await ask('Show the working');
                check(board()===next.reason && tables().length===1,'missing working');
                check(document.documentElement.scrollWidth<=innerWidth,'table overflow');
              }
            }
            await ask('Back to my question');
            check(tables().length===0 && spoken()===methodOrder && !record(),'lost method or gained a record');
          }
          choose('Back to the problem');
          const [wrong]=Object.keys(coach.retry);
          await ask(wrong);
          check(board().includes(coach.retry[wrong])&&!board().includes(coach.reason),'first clue');
          await ask('Why doesn’t that work?');
          check(board().includes(coach.rethink[wrong]),'second clue');
          await ask(coach.answer);
          check(board().includes(coach.method.prompt)&&!board().includes(coach.method.reason),'premature method');
          choose(coach.method.answer);
          choose('New problem');
          check(board()===coach.transfer,'fresh transfer');
          await ask(coach.discussion.ideas[0].terms[0]);
          check(board()===coach.discussion.ideas[0].ask,'first question');
          await ask(coach.discussion.ideas[1].terms[0]);
          check(board()===coach.discussion.connect,'connection');
          await ask('Check an AI claim');
          const order=()=>[...get('teacher-decisions').querySelectorAll('[data-spoken-choice]')].map(b=>b.textContent).join('|');
          const prior=order();
          await ask(claim.alternative+'?');
          check(order()===prior&&!board().includes(claim.reason),'tentative claim scored');
          choose(claim.alternative);
          check(board().includes(claim.clue)&&!board().includes(claim.reason)&&order()===prior,'claim clue');
          choose(claim.answer);
          check(board().includes(claim.reason)&&record()?.gap===1,'claim revision');
          const prediction=coach.discussion.prediction;
          if(prediction){
            const saved=JSON.stringify(record());
            check(board().includes(prediction.cues[teacher.dataset.teacher])&&board().includes(prediction.prompt),'teacher prediction');
            choose(prediction.answer);
            check(board()===prediction.evidence.prompt,'reason required after prediction');
            choose(prediction.evidence.answer);
            check(board().endsWith(prediction.reason)&&JSON.stringify(record())===saved,'prediction rewrote review');
          }
          check(document.documentElement.scrollWidth<=innerWidth,'overflow');
          get('stage-close').click();
          count++;
        }
      }
      return count;
    }""",keys)
    assert count==48 and not errors,(count,errors)
    print('Six recordings and 48 offline teacher-and-lesson combinations passed')
