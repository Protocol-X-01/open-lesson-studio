"""Check TalkBack requests during offline classroom activities on disposable emulators."""
import argparse
import json
from pathlib import Path
import re
import subprocess
from time import monotonic, sleep

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('serial')
activity = parser.add_mutually_exclusive_group()
activity.add_argument('--working-step',action='store_true',help='Start at the badge calculation retry on OLSDiscard5')
activity.add_argument('--discard',action='store_true',help='Start on the expanded shared notebook on OLSDiscard5')
activity.add_argument('--function-table',action='store_true',help='Check the saved Grade 8 function table on OLSAlgebra0bb44a5')
activity.add_argument('--sensor-plot',action='store_true',help='Check numeric axis labels on the saved Grade 8 plot on OLSMathsNative')
activity.add_argument('--arch-plot',action='store_true',help='Check numeric axis labels on the saved GCSE arch on OLSUpperMaths')
activity.add_argument('--circuits',action='store_true',help='Check the saved circuit method on OLSPhysicsEngland')
activity.add_argument('--chart',action='store_true',help='Start on Publish the rack report with the teacher board focused')
activity.add_argument('--volume',action='store_true',help='Start on Stack the layers with the teacher board focused')
activity.add_argument('--sundial',action='store_true',help='Check a staged sundial review on OLSHelp')
activity.add_argument('--primary-investigation',choices=['england','us'],
                      help='Check the selected primary course on OLSPrimaryA11y')
activity.add_argument('--measurement-model',choices=['england','us'],
                      help='Check the selected first-year measurement lesson on OLSMeasure1FBF')
activity.add_argument('--teacher-comparison',action='store_true',
                      help='Check the saved Grade 1 tile lesson on OLSTeacherVoices')
activity.add_argument('--evidence-comparison',choices=['england','us'],
                      help='Check a saved first evidence lesson on OLSPrimary018')
activity.add_argument('--matter-comparison',choices=['england','us'],
                      help='Check a saved matter practical lesson on OLSMatter3febbcf')
activity.add_argument('--chemistry-comparison',choices=['england','us'],
                      help='Check the saved chemistry lesson on OLSChemistryReader')
activity.add_argument('--reading',choices=[f'{region}-{i}' for region in ('england','us') for i in range(3)],
                    help='Check the evidence activity for a region and zero-based lesson on OLSHunt')
args = parser.parse_args()
if args.chemistry_comparison:
    emulator = 'OLSChemistryReader'
elif args.circuits:
    emulator = 'OLSPhysicsEngland'
elif args.arch_plot:
    emulator = 'OLSUpperMaths'
elif args.sensor_plot:
    emulator = 'OLSMathsNative'
elif args.function_table:
    emulator = 'OLSAlgebra0bb44a5'
elif args.evidence_comparison:
    emulator = 'OLSPrimary018'
elif args.matter_comparison:
    emulator = 'OLSMatter3febbcf'
elif args.teacher_comparison:
    emulator = 'OLSTeacherVoices'
elif args.measurement_model:
    emulator = 'OLSMeasure1FBF'
elif args.primary_investigation:
    emulator = 'OLSPrimaryA11y'
else:
    emulator = ('OLSDiscard5' if args.discard or args.working_step else
                'OLSPanels80' if args.chart else 'OLSExplain6' if args.volume else
                'OLSHelp' if args.sundial else 'OLSHunt' if args.reading else 'OLSPictures')
if not re.fullmatch(r'emulator-\d+', args.serial):
    parser.error('Use the isolated '+emulator+' emulator')


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def adb(*parts):
    return subprocess.check_output(['adb','-s',args.serial,*parts],text=True,timeout=15).strip()


def shell(*parts):
    return adb('shell',*parts)


def foreground():
    require('org.openlessonstudio.classroom/' in shell('dumpsys window | grep mCurrentFocus'),
            'Keep the classroom in the foreground')


avd = adb('emu','avd','name').splitlines()[0]
require(avd == emulator or (args.arch_plot and avd == 'OLSCurrentEngland'), 'Unexpected emulator')
require(shell('getprop ro.kernel.qemu')=='1' and shell('getconf PAGE_SIZE')=='16384', 'Use the 16 KB emulator')
require(shell('cmd connectivity airplane-mode')=='enabled' and shell('settings get global wifi_on')=='0',
        'Test offline')
require(shell('settings get secure tts_default_synth')=='org.openlessonstudio.speechtest', 'Set the test voice')
require('com.google.android.marvin.talkback' in shell('settings get secure enabled_accessibility_services'),
        'Enable TalkBack')
pid = shell('pidof org.openlessonstudio.speechtest')
require(pid.isdigit(), 'No test engine process')


def events():
    log = adb('logcat','-d','--pid='+pid,'-v','raw','-s','OLSCheck:I')
    return [item for item in log.splitlines() if re.fullmatch(r'[a-z0-9-]+',item)]


def press(key,*expected,exclude=(),one_of=()):
    foreground()
    before = events()
    if key == 'SHIFT_TAB':
        shell('input','keycombination','KEYCODE_SHIFT_LEFT','KEYCODE_TAB')
    else:
        shell('input','keyevent',key)
    deadline = monotonic()+7
    while True:
        slow_tab = (args.function_table or args.sensor_plot or args.arch_plot or args.circuits or args.chart or args.volume or args.discard or args.working_step or
                    args.primary_investigation or args.measurement_model or args.teacher_comparison or
                    args.evidence_comparison or args.matter_comparison or args.chemistry_comparison)
        sleep(1.35 if slow_tab and key in ('TAB','SHIFT_TAB') else .4)
        log = events()
        require(log[:len(before)]==before, 'Speech log changed during test')
        new = log[len(before):]
        require(not set(exclude).intersection(new), 'Unexpected evidence '+str(new))
        remaining = iter(new)
        if all(part in remaining for part in expected) and (not one_of or set(one_of).intersection(new)):
            print(key,*new,flush=True)
            sleep(.5)
            return new
        require(monotonic()<deadline, 'Expected '+str(expected)+' after '+key+', got '+str(new))


def reading_activity(selection):
    region,index = selection.split('-')
    courses = json.loads((Path(__file__).resolve().parents[2]/'courses/pathways.json').read_text())
    course = next(c for c in courses if c['id'] == region+'-ks1-english')
    lesson = course['lessons'][int(index)]
    hunt = lesson['coach']['reading']['hunt']
    prefix = selection+'-'

    def lines(tag,text):
        sentences = re.split(r'(?<=[.!?]) +',text)
        if len(set(sentences)) < len(sentences):
            return [prefix+tag+'-all']
        return [prefix+tag+'-'+str(i+1) for i in range(len(sentences))]

    explanation = lines('explain',hunt['explain'])
    choices = [prefix+kind+'-'+side for kind in ('quote','why') for side in ('answer','alternative')]

    def choice(kind,side):
        # Each round randomises the two buttons. Follow the spoken labels.
        options = [prefix+kind+'-'+which for which in ('answer','alternative')]
        first = press('TAB',one_of=options,exclude=explanation)
        require(len(set(first).intersection(options))==1, 'Ambiguous spoken choices')
        wanted = prefix+kind+'-'+side
        if wanted not in first:
            press('TAB',wanted,exclude=explanation)

    for _ in range(10):
        if 'find-the-evidence' in press('TAB','button'):
            break
    else:
        raise SystemExit('Could not reach Find the evidence')
    press('ENTER',*lines('passage',lesson['teach']),prefix+'quote-prompt',
          exclude=choices+explanation+[prefix+'why-prompt'])
    for kind,turn in [('quote',hunt),('why',hunt['why'])]:
        for hint in ('clue','rethink'):
            choice(kind,'alternative')
            press('ENTER',*lines(kind+'-'+hint,turn[hint]),prefix+kind+'-prompt',
                  exclude=choices+explanation)
        choice(kind,'answer')
        if kind=='quote':
            press('ENTER',prefix+'why-prompt',exclude=choices+explanation)
        else:
            press('ENTER',*explanation)
    foreground()
    print('TalkBack requested the passage, both questions, both levels of help and the explanation for',lesson['title'])


# Android sometimes announces the surrounding description as well.
# Require the target and button role on this Tab before pressing Enter.
def activate(target, *expected, exclude=(), backwards=False):
    for _ in range(12):
        events = press('SHIFT_TAB' if backwards else 'TAB')
        if target in events and 'button' in events:
            press('ENTER',*expected,exclude=exclude)
            return
    raise SystemExit('Could not reach '+target)


def primary_investigation(region):
    sound = region == 'england'

    def tab_to(target, limit=30):
        for _ in range(limit):
            if target in press('TAB'):
                return
        raise SystemExit('Could not reach '+target)

    tab_to('school-courses')
    press('ENTER')
    tab_to('course-teacher',limit=45)
    press('ENTER')
    activate('lab-investigate')
    activate('lab-prediction')
    activate('lab-model')
    tab_to('sound-snapshot' if sound else 'cart-runs')
    press('ENTER')
    if sound:
        press('DPAD_DOWN')
        press('DPAD_DOWN')
    press('DPAD_DOWN','sound-end' if sound else 'cart-all')
    results = (['sound-marker','sound-starts'] if sound else
               ['cart-slow-readings','cart-medium-readings','cart-fast-readings'])
    press('ENTER', *results)
    activate('lab-setup','sound-guide' if sound else 'cart-shortest')
    activate('lab-return','sound-original' if sound else 'cart-original',backwards=True)
    print('TalkBack requested the model observation, setup question and original lesson prompt.')


if args.teacher_comparison or args.evidence_comparison or args.matter_comparison or args.chemistry_comparison:
    if args.chemistry_comparison:
        region = args.chemistry_comparison
        course = next(c for c in json.loads((Path(__file__).resolve().parents[2]/'courses/upper-chemistry.json').read_text())
                      if c['path'] == region)
        lesson = course['lessons'][1 if region == 'england' else 2]
        prefix = 'chemistry-'+region
    elif args.matter_comparison:
        region = args.matter_comparison
        course_id = 'england-year5-mixtures' if region == 'england' else 'us-grade5-matter'
        courses = json.loads((Path(__file__).resolve().parents[2]/'courses/pathways.json').read_text())
        course = next(course for course in courses if course['id'] == course_id)
        lesson = next(lesson for lesson in course['lessons'] if 'practical' in lesson)
        prefix = 'matter-'+region
    elif args.evidence_comparison:
        region = args.evidence_comparison
        course_id = 'england-year6-evidence' if region == 'england' else 'us-grade4-accounts'
        courses = json.loads((Path(__file__).resolve().parents[2]/'courses/pathways.json').read_text())
        lesson = next(course for course in courses if course['id'] == course_id)['lessons'][0]
        prefix = 'evidence-'+region
    else:
        courses = json.loads((Path(__file__).resolve().parents[2]/'courses/primary-foundations.json').read_text())
        lesson = next(course for course in courses if course['id'] == 'us-grade1-length')['lessons'][2]
        prefix = 'tile'
    inquiry = lesson['inquiries'][0]

    def comparison_tags(part,text):
        return [f'{prefix}-{part}-{i}' for i,_ in enumerate(re.split(r'(?<=[.!?]) +',text))]

    for target,limit in [('school-courses',35),('course-teacher',45)]:
        for _ in range(limit):
            if target in press('TAB'):
                press('ENTER')
                break
        else:
            raise SystemExit('Could not reach '+target)
    activate(prefix+'-inquiry-0',*comparison_tags('why',inquiry['first']))
    activate('tile-compare',*comparison_tags('maya','Maya asks. '+inquiry['approaches']['Maya']),
             *comparison_tags('daniel','Daniel asks. '+inquiry['approaches']['Daniel']))
    activate('tile-return',*comparison_tags('original',lesson['try']))
    if args.chemistry_comparison:
        reason = prefix+'-method-reason'
        activate('check-my-method',prefix+'-method-prompt',exclude=[reason])
        options = [prefix+'-method-'+side for side in ('answer','alternative')]
        first = press('TAB','button',one_of=options,exclude=[reason])
        spoken = set(first).intersection(options)
        require(len(spoken) == 1,'Expected one chemistry choice')
        other = next(option for option in options if option not in spoken)
        press('TAB','button',one_of=[other],exclude=[reason])
        wanted = prefix+'-method-answer'
        if other != wanted:
            press('SHIFT_TAB','button',one_of=[wanted],exclude=[reason])
        press('ENTER',reason)
        print('TalkBack requested both choices and the explanation after an explicit method choice.',flush=True)
    foreground()
    print('TalkBack requested both named teacher prompts and the original problem.')
    raise SystemExit(0)
elif args.measurement_model:
    for _ in range(35):
        if 'school-courses' in press('TAB'):
            break
    else:
        raise SystemExit('Could not reach School courses')
    press('ENTER')
    prefix = 'measure-'+args.measurement_model
    for _ in range(45):
        if {prefix+'-action-0','button'}.issubset(press('TAB')):
            break
    else:
        raise SystemExit('Could not reach the measurement control')
    press('ENTER',prefix+'-observe-1-0',prefix+'-observe-1-1')
    print('TalkBack requested both sentences describing the adjusted model.')
    raise SystemExit(0)
elif args.primary_investigation:
    primary_investigation(args.primary_investigation)
    raise SystemExit(0)


def sundial():
    full = ['help-full-1','help-full-2','help-full-3']
    easy = ['help-easy-1','help-easy-2']
    prediction = ['help-predict-1','help-predict-2','help-predict-3']
    hint = ['help-hint-1','help-hint-2']
    activate('help-simple',*easy,exclude=full)
    activate('help-detail',*full,exclude=easy)
    activate('help-simple',*easy,exclude=full)
    activate('help-moon',*prediction,exclude=hint)
    activate('help-offer',*hint)
    foreground()
    print('TalkBack requested both versions, the moonlight prediction and the clue.')


if args.working_step:
    solution = ['badge-explain','badge-bridge']
    activate('step-open','badge-prompt',exclude=solution)
    activate('step-show',*solution)
    activate('step-return','step-original')
    foreground()
    print('TalkBack requested the intermediate question, worked step and return to the reason.')
    raise SystemExit(0)

if args.discard:
    prompt = ['discard-prompt','discard-restore','discard-fresh','discard-other']
    activate('discard-button', *prompt)
    press('BACK')
    press('ENTER', *prompt)
    sleep(1)
    activate('discard-ok', 'discard-welcome')
    foreground()
    print('TalkBack requested the discard warning twice and the welcome after confirmation.')
    raise SystemExit(0)

if args.function_table or args.sensor_plot or args.arch_plot or args.circuits:
    for target, limit in [('school-courses',35),('course-teacher',45)]:
        for _ in range(limit):
            if target in press('TAB'):
                press('ENTER')
                break
        else:
            raise SystemExit('Could not reach '+target)
    if args.circuits:
        reason = 'circuits-reason'
        activate('check-my-method','circuits-prompt',exclude=[reason])
        activate('circuits-alternative','circuits-clue',exclude=[reason])
        activate('circuits-answer',reason)
        foreground()
        print('TalkBack requested the circuit method, retry clue and worked reason.')
        raise SystemExit(0)
    if args.sensor_plot or args.arch_plot:
        question = 'arch-question' if args.arch_plot else 'sensor-question'
        activate('function-table-label',question)
        activate('sensor-show')
        coordinates = ([f'arch-{index}' for index in range(1,6)] if args.arch_plot
                       else ['sensor-first','sensor-last'])
        for coordinate in coordinates:
            press('TAB',coordinate,one_of=['button'],exclude=set(coordinates)-{coordinate})
        press('ENTER')
        foreground()
        print('TalkBack requested each coordinate label with axis names, units and exact values.')
        raise SystemExit(0)
    reason = 'function-table-reason'
    activate('function-table-label','function-table-prompt',exclude=[reason])
    activate('function-table-alternative','function-table-clue','function-table-prompt',exclude=[reason])
    activate('function-table-answer',reason)
    foreground()
    print('TalkBack requested the table question, the retry clue and the corrected explanation.')
    raise SystemExit(0)

if args.chart:
    solution = ['chart-half','chart-check']
    activate('chart-start','chart-whole',exclude=solution)
    activate('chart-yes','chart-group','chart-full','chart-whole',exclude=solution)
    activate('chart-no',*solution)
    activate('chart-return','chart-original')
    foreground()
    print('TalkBack requested the prediction, clue, fractional explanation and original question.')
    raise SystemExit(0)

if args.volume:
    # The answer is synthetic. Never inspect or log arbitrary speech text.
    for _ in range(16):
        ids = press('TAB')
        if 'box-field' in ids and 'button' not in ids:
            break
    else:
        raise SystemExit('Could not reach the question field')
    foreground()
    shell('input text Twelve%scubic%sinches%sbecause%sI%scounted%sthe%scubes')
    sleep(1)
    activate('box-ask','box-layer','box-more',exclude=['box-solution','box-method'])
    activate('box-why','box-rethink','box-height',exclude=['box-solution','box-method'])
    activate('check-my-method','box-method',exclude=['box-solution'])
    activate('box-cubes','box-reason',exclude=['box-solution'])
    foreground()
    print('TalkBack requested the specific clue, second clue, method check and explanation.')
    raise SystemExit(0)

if args.sundial:
    sundial()
    raise SystemExit(0)

if args.reading:
    reading_activity(args.reading)
    raise SystemExit(0)


def describe(key,part,opposite):
    # Both views start with the same sentence. Require each distinguishing
    # position and the question during this key event, before either answer.
    press(key,'describe-the-start','stream-ask-1','stream-ask-2',
          'stream-'+part+'-1','stream-'+part+'-2','stream-'+part+'-3',
          exclude=['stream-'+opposite+'-2','stream-'+opposite+'-3','choice-left','choice-right'])


def retry():
    press('ENTER','stream-hint-1','stream-hint-2',exclude=['stream-explain-2'])


def explain():
    press('ENTER','stream-explain-1','stream-explain-2','stream-explain-3')


describe('TAB','first','second')
press('TAB','choice-left')
retry()
press('TAB','choice-right')
explain()
press('TAB','next-picture')
describe('ENTER','second','first')
press('TAB','choice-left')
press('TAB','choice-right')
retry()
press('DPAD_LEFT','choice-left')
explain()
foreground()
print('TalkBack requested both questions and starting positions before the choices, then both hints and explanations.')
