"""Exercise course questions during and outside a fraction checkpoint with no network."""
import argparse
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page',type=Path,default=Path(__file__).resolve().parents[1]/'index.html')
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce',viewport={'width':320,'height':640})
    page_errors = []
    page.on('pageerror',lambda error: page_errors.append(str(error)))
    page.on('request',lambda request: page_errors.append(request.url) if request.url.startswith('http') else None)
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    count = page.evaluate("""()=>{
      const get=id=>document.getElementById(id);
      const board=()=>get('tutor-answer').textContent;
      const buttons=()=>[...get('teacher-decisions').children];
      const order=()=>buttons().filter(b=>b.dataset.spokenChoice).map(b=>b.textContent).join('|');
      const click=label=>buttons().find(b=>b.textContent===label).click();
      const ask=text=>{get('tutor-question').value=text;get('tutor-form').requestSubmit()};
      const check=(pass,msg)=>{if(!pass) throw Error(msg+' / '+board());};
      const course=schoolLibrary.courses.find(c=>c.id==='ks2/Mathematics');
      let count=0;
      for(const teacher of document.querySelectorAll('#teachers [data-teacher]')){
        get('choose-teacher').click();
        teacher.click();
        for(const [index,lesson] of course.lessons.entries()) for(const topic of lesson.inquiries){
          studioReview.restore({version:1,records:{}});
          studioLibrary.openCourse(course,index);
          get('course-discuss').click();
          for(const question of topic.questions){
            check(studioReplyDraft(question)?.request==='Explore this idea','question preview');
            ask(question);
            check(board()===topic.first,'first explanation');
            click('Show me another way');
            check(board()===topic.again,'another example');
            click('Back to the activity');
          }
          click('Check my method');
          const step=lesson.checkpoint.method;
          const choices=order();
          ask(topic.questions[0]);
          check(board().includes(topic.first) && order()===choices,'answer choices changed');
          ask('Why?');
          check(board().includes(topic.again) && order()===choices,'question follow-up');
          click(step.answer);
          const reasons=order();
          ask(topic.questions[1]);
          check(board().includes(topic.first) && order()===reasons,'reason choices changed');
          click('Show me another way');
          check(board().includes(topic.again) && order()===reasons,'reason follow-up');
          check(!board().includes(step.reason) && !board().includes(lesson.check),'early worked answer');
          check(Object.keys(studioReview.snapshot().records).length===0,'inquiry scheduled review');
          click(step.reasoning.idea);
          click('Try a new example');
          const transfer=lesson.checkpoint.transfer;
          click(transfer.answer);
          click(transfer.reasoning.idea);
          check(studioReview.snapshot().records[course.id+'/'+index]?.gap===1,'inquiry treated as independent');
          get('stage-close').click();
          count++;
        }
      }
      return count;
    }""")
    assert count==48 and not page_errors,(count,page_errors)
    print(count,'offline teacher and inquiry combinations passed')
