"""Test offline classroom choice transcripts and device voice input, without a microphone."""
from pathlib import Path
import argparse
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--page', type=Path, default=Path(__file__).resolve().parents[1]/'index.html')
parser.add_argument('--baseline',action='store_true')
args = parser.parse_args()
cases = {
    '1306':['one thousand three hundred and six','one thousand three hundred six','1,306'],
    '1036':['one thousand and thirty six','one thousand thirty-six'],
    '005':['zero zero five','oh oh five'],
    '500':['five hundred'],
    '2 009 004':['two million nine thousand and four','two million nine thousand four','2,009,004'],
    '2 090 004':['two million ninety thousand and four','two million ninety thousand four','2090004'],
    '80 999':['eighty thousand nine hundred and ninety nine','eighty thousand nine hundred ninety-nine'],
    '81 002':['eighty one thousand and two','eighty-one thousand two','81,000 and 2'],
    '7 000':['seven thousand'], '6 000':['six thousand'],
    '320':['three hundred twenty','three hundred and twenty'],
    '16 cm':['sixteen centimeters','sixteen centimetres'],
    '8 cm':['eight centimeters','eight centimetres'],
    'Two million':['2000000'], 'Nine hundred thousand':['900,000'],
    '6.2':['six point two'], 'Negative two':['minus two','-2'], 'Positive two':['+2'],
    '3.2 thousand':['three point two thousand','three thousand two hundred'],
    '5 thousand':['five thousand'],
    '12 light-minutes':['twelve light minutes'], '12 light-years':['twelve light years'],
    'One and a half':['1.5','three halves'], 'Two thirds':['2/3'],
    'One GiB':['one gibibyte'], 'One GB':['one gigabyte'],
    'The count in GiB':['the count in gibibytes'], 'The count in GB':['the count in gigabytes'],
    'The author’s surname':["the author's surname"],
}
reject = {'005':['five','5','zero five','0-0-5'], '2 009 004':['2009,004','two million nine hundred and four'],
          'One GiB':['one gigabit','one G','one gb or one gib'], '16 cm':['sixteen','sixteen metres'],
          'Negative two':['two','--2'], '6.2':['six two'], '12 light-years':['twelve years'],
          'One and a half':['one half','two over zero']}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(offline=True,reduced_motion='reduce')
    page.goto(args.page.resolve().as_uri())
    page.click('#welcome-skip')
    page.click('a[href="#school-courses"]:not([data-stage])')
    result = page.evaluate("""([cases,reject,baseline])=>{
      const get=id=>document.getElementById(id);
      const click=label=>[...get('teacher-decisions').children].find(b=>b.textContent===label).click();
      const seen=new Set(), missed=[], unsafe=[], audio=[];
      if(!baseline){
        Object.defineProperty(window,'speechSynthesis',{value:{
          getVoices:()=>[{localService:true,lang:'en-GB'}],cancel(){},addEventListener(){},removeEventListener(){},
          speak(utterance){audio.push(utterance.text);utterance.onend();}
        }});
        Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text;}}});
      }
      let count=0, checked=0;
      for(const course of schoolLibrary.courses) for(const [i,l] of course.lessons.entries()) if(l.checkpoint){
        studioLibrary.openCourse(course,i);
        get('course-discuss').click();
        click('Check my method');
        for(const step of [l.checkpoint.method,l.checkpoint.transfer]){
          const before=JSON.stringify(studioReview.snapshot());
          if(!baseline){
            audio.length=0;
            get('hear-tutor').click();
            for(const label of step.choices){
              const spoken=studioWrittenReply.readNumberChoice(label);
              if(!audio.join(' ').includes(spoken)||studioReplyPreview(spoken)!==label)
                throw Error([label,spoken,audio].join(' | '));
            }
            for(const [raw,spoken] of [['0631','zero six three one'],['0.062','0.062'],['0.002','0.002'],['18 000','18000']]){
              if(step.prompt.includes(raw)&&!audio.join(' ').includes(spoken)) throw Error(audio.join(' '));
            }
          }
          for(const label of step.choices){
            seen.add(label);
            for(const words of cases[label]||[]){
              count++;
              if(studioReplyPreview(words)!==label) missed.push(words);
              if(studioReplyPreview('not '+words)||studioReplyPreview(words+' or something else')) unsafe.push(words);
            }
            for(const words of reject[label]||[]) if(studioReplyPreview(words)) unsafe.push(words);
            if(studioReplyPreview(label)!==label) throw Error(label);
            checked++;
          }
          if(before!==JSON.stringify(studioReview.snapshot())) throw Error('preview changed review');
          click(step.answer);
          if(l.checkpoint.requireReason) click(step.reasoning.idea);
          if(step===l.checkpoint.method) click('Try a new example');
        }
      }
      let reviewCards=0;
      if(!baseline) for(const course of schoolLibrary.courses) for(const [i,l] of course.lessons.entries()) if(l.checkpoint){
        const key=course.id+'/'+i;
        for(const [variant,card] of [l.review,l.review.alternate,l.review.extension].entries()){
          studioReview.restore({version:1,records:{[key]:{gap:3,due:1,variant}}});
          get('review-list').open=true;
          get('review-start').click();
          const before=JSON.stringify(studioReview.snapshot());
          if(get('review-prompt').textContent!==card.prompt) throw Error(key+' prompt');
          for(const phase of [card,card.reasoning]){
            audio.length=0;
            document.querySelector('[data-read-lesson=recall]').click();
            const buttons=[...get('review-options').children];
            if(buttons.length!==3) throw Error(key+' missing buttons');
            for(const b of buttons){
              const line=b.getAttribute('aria-label');
              const reading=line.slice(line.indexOf('. ')+2);
              if(!audio.join(' ').includes(line)||!studioWrittenReply.reviewChoiceMatches(b.textContent,reading))
                throw Error([key,line,audio].join(' | '));
              if(phase===card&&card.readDigits&&reading.split(' ').length!==b.textContent.replaceAll(' ','').length)
                throw Error(key+' read as a whole number');
            }
            if(before!==JSON.stringify(studioReview.snapshot())) throw Error(key+' read scheduled a review');
            buttons.find(b=>b.textContent===phase.answer).click();
          }
          if(studioReview.snapshot().records[key].gap!==7) throw Error(key+' reasoning');
          reviewCards++;
        }
      }
      return {count,checked,reviewCards,missed,unsafe,absent:Object.keys(cases).filter(k=>!seen.has(k))};
    }""",[cases,reject,args.baseline])
    print(result)
    assert result['checked']==144 or (args.baseline and result['checked'] in (108,120,132))
    assert not result['absent'] and not result['unsafe']
    assert args.baseline or (not result['missed'] and result['reviewCards']==108)
    browser.close()
