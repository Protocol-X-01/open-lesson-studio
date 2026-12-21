"""Run on an already installed, fresh English classroom on an isolated 16 KB emulator."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from time import monotonic, sleep

APP = 'org.openlessonstudio.classroom'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--device', required=True)
parser.add_argument('--greeting',action='store_true',
                    help='Play, stop and replay the embedded welcome recording offline')
parser.add_argument('--primary-reading', choices=['england','us'],
                    help='Play a bundled reading and revise a typed misconception on a fresh launch')
parser.add_argument('--primary-science', choices=['england','us'],
                    help='Try a regional primary science lesson and open its workbook offline')
parser.add_argument('--first-science', choices=['england','us'],
                    help='Try Year 1 plants or Grade 1 design and open its workbook offline')
parser.add_argument('--measurement-model', choices=['england','us'],
                    help='Exercise the first-year cups or tiles and verify native audio playback')
parser.add_argument('--teacher-comparison', choices=['england','us'],
                    help='Play and stop a pair of recorded teacher approaches offline')
parser.add_argument('--evidence-teacher-comparison', choices=['england','us'],
                    help='Check a new English lesson, native coaching audio and transfer offline')
parser.add_argument('--matter-teacher-comparison', choices=['england','us'],
                    help='Check a regional matter practical, native coaching audio and transfer offline')
parser.add_argument('--matter-workbook', choices=['england','us'],
                    help='Enter synthetic working and open the regional matter workbook in Android Print Spooler')
parser.add_argument('--workbook-with-answers', action='store_true',
                    help='Include synthetic working in the selected workbook print job')
parser.add_argument('--secondary-maths', choices=['england','us'],
                    help='Try a regional maths lesson and revise a method choice offline')
parser.add_argument('--upper-maths', action='store_true',
                    help='With --secondary-maths, exercise quadratic graphs or Algebra I models')
parser.add_argument('--maths-workbook', action='store_true',
                    help='With --upper-maths, open the regional workbook with synthetic working present')
parser.add_argument('--maths-prediction', action='store_true',
                    help='With --upper-maths, test an AI claim using a new prediction and evidence offline')
parser.add_argument('--stage-arch-reader', action='store_true',
                    help='With --upper-maths, save the England model arch for a cold TalkBack run')
parser.add_argument('--algebra-followups', action='store_true',
                    help='Check smaller algebra examples and decimal correction in the England lesson')
parser.add_argument('--sensor-plots',action='store_true',
                    help='Trace California sensor readings and return from offline teacher help')
parser.add_argument('--maths-evidence',action='store_true',
                    help='Check the regional cancellation or interval coaching and restore the original method')
parser.add_argument('--stage-maths-reader', action='store_true',
                    help='Save the first Grade 8 function lesson for a separate TalkBack check')
parser.add_argument('--stage-sensor-reader', action='store_true',
                    help='Save the third Grade 8 sensor lesson for a cold TalkBack run')
parser.add_argument('--stage-matter-reader', action='store_true',
                    help='Save the selected matter lesson for a cold TalkBack run')
parser.add_argument('--stage-evidence-reader', action='store_true',
                    help='Save the selected evidence lesson for a cold TalkBack run')
parser.add_argument('--stage-measurement-reader', action='store_true',
                    help='Save the selected measurement lesson for a cold TalkBack run')
parser.add_argument('--primary-investigation', choices=['england','us'],
                    help='Trace a sound path or repeat cart runs with the teacher offline')
parser.add_argument('--everyday-comparisons', action='store_true',
                    help='Try ice and echo investigations and complete written quantities offline')
parser.add_argument('--offline-reply-sources', action='store_true',
                    help='Check that Android offline replies display their sources without model controls')
parser.add_argument('--transfer-drafts', choices=['england','us'],
                    help='Keep tentative transfer answers editable before checking a definite result')
parser.add_argument('--stage-transfer-reader', action='store_true',
                    help='Open the fresh transfer question for a separate Android accessibility check')
parser.add_argument('--stage-investigation-reader', action='store_true',
                    help='Save the selected primary course before enabling TalkBack')
parser.add_argument('--review-cycle', action='store_true',
                    help='Advance a fresh disposable Pixel 6 emulator clock through scheduled review dates')
parser.add_argument('--review-evidence', choices=['england','us'],
                    help='With --review-cycle, save a reading discussion and return to a fresh passage')
parser.add_argument('--review-work',action='store_true',
                    help='With --review-cycle, work through a coin subtotal and resume the explanation')
parser.add_argument('--review-inquiry', action='store_true',
                    help='With --review-cycle, reverse and restore the date, explore a sundial and return on day two')
parser.add_argument('--review-primary', choices=['england','us'],
                    help='With --review-cycle, use a guided primary science example and revisit fresh questions')
parser.add_argument('--review-english', choices=['england','us'],
                    help='With --review-cycle, use a secondary English example and revisit fresh questions')
parser.add_argument('--review-upper-maths', choices=['england','us'],
                    help='With --review-cycle, test numerical coaching and the delayed upper-secondary transfer')
parser.add_argument('--review-physics', choices=['england','us'],
                    help='With --review-cycle, test a guided circuits or momentum review and its next two variants')
parser.add_argument('--stage-physics-review-reader', action='store_true',
                    help='Stop at the guided example control for a separate TalkBack check')
parser.add_argument('--upper-review-part', choices=['coach','day1','day4','day11','day12'],
                    help='Run one part of the upper-secondary check, reopening the saved notebook for each review day')
parser.add_argument('--notebook-restart', action='store_true',
                    help='Test draft discard and interrupted deletion on a fresh, disposable classroom')
parser.add_argument('--drawing', action='store_true',help='Explore the tap drawing before answering')
parser.add_argument('--puzzle-reason', action='store_true',
                    help='Type and revise a counting explanation in Maya’s second puzzle')
parser.add_argument('--puzzle-screens', type=Path, metavar='NEW_DIRECTORY',
                    help='Capture the three counting replies on a fresh test emulator')
parser.add_argument('--source-trail', action='store_true',
                    help='Start with the teacher open on Check the source trail in California Grades 9–10')
parser.add_argument('--explained-choice', action='store_true',
                    help='Revise a volume answer with a reason and apply it to a depth problem')
parser.add_argument('--energy', choices=['england','us'],
                    help='Check a thermal model and practical readings on a fresh offline emulator')
parser.add_argument('--upper-physical', choices=['england','us'],
                    help='Try England circuits or California momentum on a fresh offline emulator')
parser.add_argument('--upper-chemistry', choices=['england','us'],
                    help='Try the regional chemistry inquiry, paired teachers and fresh practice offline')
parser.add_argument('--stage-chemistry-reader', action='store_true',
                    help='Save the selected chemistry lesson for a cold TalkBack launch')
parser.add_argument('--physics-workbook', action='store_true',
                    help='With --upper-physical, open the regional workbook after the lesson')
parser.add_argument('--physics-investigation', action='store_true',
                    help='With --upper-physical, check the final lesson investigation and its worked comparison')
parser.add_argument('--stage-circuit-reader',action='store_true',
                    help='With --upper-physical england, save the first circuit lesson for TalkBack')
parser.add_argument('--fractions', action='store_true',
                    help='Revise an equal-shares misconception and complete a new fraction problem offline')
parser.add_argument('--fraction-lines', action='store_true',
                    help='Trace California Grade 3 fractions and ask for a hint offline')
parser.add_argument('--number-reasoning', action='store_true',
                    help='Explain and revise two place-value choices on a fresh Pixel 6 emulator')
parser.add_argument('--science-coaching', action='store_true',
                    help='Ask Maya for help with a violin prediction on a fresh Pixel 6 emulator')
parser.add_argument('--science-inquiry',nargs='?',const='daylight',choices=['daylight','shadows','rescue'],
                    help='Run an offline investigation on a fresh Pixel 6 emulator')
parser.add_argument('--secondary-computing', action='store_true',
                    help='Trace a carry and group scanner events on a fresh Pixel 6 emulator')
parser.add_argument('--stage-chart',action='store_true',
                    help='Stop at the Grade 7 chart teacher board for TalkBack on OLSPanels80')
parser.add_argument('--teacher-panels', action='store_true',
                    help='With --secondary-computing, try the binary lamps and California gate board')
parser.add_argument('--smaller-examples', action='store_true',
                    help='Test two guided detours in the secondary computing journey')
parser.add_argument('--keyboard-fit', action='store_true',
                    help='Check the smaller example with the Pixel 6 on-screen keyboard open')
parser.add_argument('--computing-screens', type=Path, metavar='NEW_DIRECTORY',
                    help='Save the carry and event log results from the computing journey')
args = parser.parse_args()
if args.greeting and any(value for key,value in vars(args).items() if key not in ('device','greeting')):
    parser.error('Run the greeting check on its own')
classroom_test = (args.stage_chart or args.primary_reading or args.primary_science or args.first_science or args.primary_investigation or
                  args.measurement_model or args.teacher_comparison or args.evidence_teacher_comparison or args.matter_teacher_comparison or
                  args.secondary_maths or args.offline_reply_sources or args.everyday_comparisons or args.secondary_computing or args.science_inquiry or
                  args.science_coaching or args.number_reasoning or args.explained_choice or args.fractions or args.energy or args.upper_physical or args.upper_chemistry or
                  args.matter_workbook or args.fraction_lines or args.transfer_drafts)
if args.stage_chart and any(value for key,value in vars(args).items() if key not in ('device','stage_chart')):
    parser.error('Run chart staging on its own')
if args.explained_choice and any(value for key,value in vars(args).items() if key not in ('device','explained_choice')):
    parser.error('Run explained choice on its own')
if args.primary_reading and any(value for key,value in vars(args).items() if key not in ('device','primary_reading')):
    parser.error('Run primary reading on its own')
if args.primary_science and any(value for key,value in vars(args).items() if key not in ('device','primary_science')):
    parser.error('Run primary science on its own')
if args.first_science and any(value for key,value in vars(args).items() if key not in ('device','first_science')):
    parser.error('Run first-year science on its own')
if args.measurement_model and any(value for key,value in vars(args).items()
                                  if key not in ('device','measurement_model','stage_measurement_reader')):
    parser.error('Run the measurement model on its own')
if args.stage_measurement_reader and not args.measurement_model:
    parser.error('--stage-measurement-reader requires --measurement-model')
if args.teacher_comparison and any(value for key,value in vars(args).items()
                                   if key not in ('device','teacher_comparison')):
    parser.error('Run the teacher comparison on its own')
if args.evidence_teacher_comparison and any(value for key,value in vars(args).items()
                                            if key not in ('device','evidence_teacher_comparison','stage_evidence_reader')):
    parser.error('Run the English teacher comparison on its own')
if args.matter_teacher_comparison and any(value for key,value in vars(args).items()
                                         if key not in ('device','matter_teacher_comparison','stage_matter_reader')):
    parser.error('Run the matter teacher comparison on its own')
if args.matter_workbook and any(value for key,value in vars(args).items()
                               if key not in ('device','matter_workbook','workbook_with_answers')):
    parser.error('Run the matter workbook on its own')
if args.workbook_with_answers and not (args.matter_workbook or args.maths_workbook or args.physics_workbook):
    parser.error('--workbook-with-answers requires a workbook check')
if args.secondary_maths and any(value for key,value in vars(args).items()
                               if key not in ('device','secondary_maths','stage_maths_reader','stage_sensor_reader','algebra_followups',
                                              'sensor_plots','maths_evidence','upper_maths','maths_workbook',
                                              'workbook_with_answers','stage_arch_reader','maths_prediction')):
    parser.error('Run the secondary maths check on its own')
if args.upper_maths and (not args.secondary_maths or any((args.maths_evidence,args.sensor_plots,args.algebra_followups,
                                                          args.stage_maths_reader,args.stage_sensor_reader))):
    parser.error('--upper-maths requires a standalone --secondary-maths check')
if args.maths_workbook and not args.upper_maths:
    parser.error('--maths-workbook requires --upper-maths')
if args.maths_prediction and (not args.upper_maths or args.maths_workbook or args.stage_arch_reader):
    parser.error('--maths-prediction requires --upper-maths on its own')
if args.stage_arch_reader and (not args.upper_maths or args.secondary_maths != 'england' or args.maths_workbook):
    parser.error('--stage-arch-reader requires --secondary-maths england --upper-maths')
if args.maths_evidence and (not args.secondary_maths or any((args.sensor_plots,args.algebra_followups,args.stage_maths_reader))):
    parser.error('--maths-evidence requires a standalone --secondary-maths check')
if args.sensor_plots and (args.secondary_maths != 'us' or args.stage_maths_reader):
    parser.error('--sensor-plots requires a standalone --secondary-maths us check')
if args.algebra_followups and args.secondary_maths != 'england':
    parser.error('--algebra-followups requires --secondary-maths england')
if args.stage_maths_reader and args.secondary_maths != 'us':
    parser.error('--stage-maths-reader requires --secondary-maths us')
if args.stage_sensor_reader and (args.secondary_maths != 'us' or
                                 any((args.stage_maths_reader,args.sensor_plots,args.maths_evidence))):
    parser.error('--stage-sensor-reader requires a standalone --secondary-maths us check')
if args.stage_matter_reader and not args.matter_teacher_comparison:
    parser.error('--stage-matter-reader requires --matter-teacher-comparison')
if args.stage_evidence_reader and not args.evidence_teacher_comparison:
    parser.error('--stage-evidence-reader requires --evidence-teacher-comparison')
if args.primary_investigation and any(value for key,value in vars(args).items()
                                      if key not in ('device','primary_investigation','stage_investigation_reader')):
    parser.error('Run the primary investigation on its own')
if args.stage_investigation_reader and not args.primary_investigation:
    parser.error('--stage-investigation-reader requires --primary-investigation')
if args.everyday_comparisons and any(value for key,value in vars(args).items()
                                    if key not in ('device','everyday_comparisons')):
    parser.error('Run the everyday comparisons on their own')
if args.offline_reply_sources and any(value for key,value in vars(args).items()
                                     if key not in ('device','offline_reply_sources')):
    parser.error('Run the offline reply sources check on its own')
if args.transfer_drafts and any(value for key,value in vars(args).items()
                                if key not in ('device','transfer_drafts','stage_transfer_reader')):
    parser.error('Run the transfer drafts check on its own')
if args.stage_transfer_reader and not args.transfer_drafts:
    parser.error('--stage-transfer-reader requires --transfer-drafts')
if args.science_coaching and any(value for key,value in vars(args).items() if key not in ('device','science_coaching')):
    parser.error('Run science coaching on its own')
if args.energy and any(value for key,value in vars(args).items() if key not in ('device','energy')):
    parser.error('Run energy activities on their own')
if args.upper_physical and any(value for key,value in vars(args).items()
                               if key not in ('device','upper_physical','physics_workbook','physics_investigation',
                                              'workbook_with_answers','stage_circuit_reader')):
    parser.error('Run upper-secondary physics on its own')
if args.stage_chemistry_reader and not args.upper_chemistry:
    parser.error('--stage-chemistry-reader requires --upper-chemistry')
if args.upper_chemistry and any(value for key,value in vars(args).items()
                               if key not in ('device','upper_chemistry','stage_chemistry_reader')):
    parser.error('Run upper-secondary chemistry on its own')
if args.physics_workbook and not args.upper_physical:
    parser.error('--physics-workbook requires --upper-physical')
if args.physics_investigation and not args.upper_physical:
    parser.error('--physics-investigation requires --upper-physical')
if args.stage_circuit_reader and (args.upper_physical != 'england' or args.physics_workbook or args.physics_investigation):
    parser.error('--stage-circuit-reader requires only --upper-physical england')
if args.fractions and any(value for key,value in vars(args).items() if key not in ('device','fractions')):
    parser.error('Run fractions on its own')
if args.fraction_lines and any(value for key,value in vars(args).items() if key not in ('device','fraction_lines')):
    parser.error('Run fraction lines on their own')
if args.number_reasoning and any(value for key,value in vars(args).items() if key not in ('device','number_reasoning')):
    parser.error('Run number reasoning on its own')
if args.science_inquiry and any(value for key,value in vars(args).items() if key not in ('device','science_inquiry')):
    parser.error('Run the investigation on its own')
if args.teacher_panels and (not args.secondary_computing or args.smaller_examples):
    parser.error('Use --teacher-panels with --secondary-computing without --smaller-examples')
if args.keyboard_fit and not args.smaller_examples:
    parser.error('--keyboard-fit requires --smaller-examples')
if args.smaller_examples and not args.secondary_computing:
    parser.error('--smaller-examples requires --secondary-computing')
if args.computing_screens and not args.secondary_computing:
    parser.error('--computing-screens requires --secondary-computing')
if args.secondary_computing and any([args.review_cycle, args.notebook_restart, args.drawing,
                                     args.puzzle_reason, args.source_trail]):
    parser.error('Run secondary computing on its own')
review_paths = [args.review_work, args.review_evidence, args.review_inquiry, args.review_primary, args.review_english,
                args.review_upper_maths, args.review_physics]
if any(review_paths) and (not args.review_cycle or sum(map(bool,review_paths)) > 1):
    parser.error('Choose one review path with --review-cycle')
if args.upper_review_part and not args.review_upper_maths:
    parser.error('--upper-review-part requires --review-upper-maths')
if args.stage_physics_review_reader and not args.review_physics:
    parser.error('--stage-physics-review-reader requires --review-physics')
if args.review_cycle and (args.notebook_restart or args.drawing or args.puzzle_reason or args.source_trail):
    parser.error('Run the review cycle on its own')
if args.puzzle_screens and not args.puzzle_reason:
    parser.error('--puzzle-screens requires --puzzle-reason')
if args.puzzle_reason and args.notebook_restart:
    parser.error('The notebook test exits before the puzzle')
if args.source_trail and (args.notebook_restart or args.drawing or args.puzzle_reason):
    parser.error('The source trail requires the open lesson instead of the welcome screen')
if not re.fullmatch(r'emulator-\d+', args.device):
    raise SystemExit('Only use this test on a disposable emulator')


def shell(*parts):
    return subprocess.check_output(['adb','-s',args.device,'shell',*parts],text=True).strip()


def require(condition, error):
    if not condition:
        raise RuntimeError(error)


def capture_reply(label):
    directory = args.puzzle_screens or args.computing_screens
    if directory:
        require(APP in shell('dumpsys','window','|','grep','mCurrentFocus'), 'Classroom lost focus')
        image = subprocess.check_output(['adb','-s',args.device,'exec-out','screencap','-p'])
        (directory / (label+'.png')).write_bytes(image)


def flatten(item):
    if not item.get('off-screen'):
        yield item
        for child in item.get('children',item.get('content',[])):
            yield from flatten(child)


def read():
    with tempfile.TemporaryDirectory() as folder:
        dest = Path(folder) / 'layout.json'
        subprocess.run(['android','--no-metrics','--sdk='+os.environ['ANDROID_HOME'],'layout', *(['--no-idle'] if args.notebook_restart or args.review_cycle or args.greeting or classroom_test else []),
                        '--device='+args.device,'-o',dest],check=True,stdout=subprocess.DEVNULL)
        windows = json.loads(dest.read_text())
    classroom = [window for window in windows if window.get('package') == APP]
    if not classroom:
        # Some CLI versions omit the package. Android itself must identify the
        # focused activity before coordinates from that window are usable.
        unnamed = [window for window in windows if window.get('type') == 'APPLICATION'
                   and window.get('focused') and 'package' not in window]
        if unnamed and APP+'/' in shell('dumpsys','window','|','grep','mCurrentFocus'):
            require(len(unnamed) == 1, 'Multiple unnamed focused application windows')
            classroom = unnamed
    return [node for window in classroom for node in flatten(window)]


def welcome():
    # The native activity can be ready before WebView has built the lesson.
    deadline = monotonic() + 60
    while True:
        try:
            nodes = read()
        except subprocess.CalledProcessError:
            # The first layout service connection may fail on a cold boot.
            # Retry only this read before sending any classroom input.
            if monotonic() >= deadline or shell('getprop','sys.boot_completed') != '1':
                raise
            sleep(2)
            continue
        if any(item.get('resource-id') == 'welcome-skip' for item in nodes):
            return nodes
        require(monotonic() < deadline, 'Welcome screen did not load on the fresh emulator')
        sleep(1)


def control(nodes, name):
    for item in nodes:
        if name in (item.get('resource-id'),item.get('text','').strip()):
            return item
    raise RuntimeError('Missing classroom control ' + name)


def touch(nodes, name):
    node = control(nodes,name)
    x,y = json.loads(node['center'])
    shell('input','tap',str(x),str(y))


def tap(nodes, name):
    touch(nodes,name)
    sleep(.6)
    return read()


def heard(nodes, words):
    return any(words in node.get('text','') for node in nodes)


def wait_audio(pid, expected):
    # A retained native stream can be idle. Check active player entries.
    deadline = monotonic() + (4 if expected else 15)
    while True:
        playing = any('AudioPlaybackConfiguration' in line and '/'+pid+' ' in line and 'state:started' in line
                      for line in shell('dumpsys','audio').splitlines())
        if playing == expected:
            return
        require(monotonic() < deadline, 'Unexpected Android audio state')
        sleep(.2)


def check_answer_bounds(nodes, bottom):
    # The test Pixel 6 has a 128 px status bar and 420 dpi density.
    # A clipped accessibility rectangle can still have a tappable centre.
    for name, css_height in [('tutor-question',64), ('ask-tutor',44)]:
        bounds = control(nodes,name)['bounds']
        x,y,right,end = map(int,re.findall(r'-?\d+',bounds))
        print(name,bounds,'available to',bottom,flush=True)
        require(0 <= x < right <= 1080 and 128 <= y < end <= bottom
                and end-y >= int(css_height*420/160)-1, name+' is clipped')


def enter(nodes,value,*,keyboard_fit=False,replace=False):
    field = control(nodes,'tutor-question')
    x,y = json.loads(field['center'])
    shell('input','tap',str(x),str(y))
    sleep(.9)
    active = read()
    require('focused' in {s.lower() for s in control(active,'tutor-question').get('state',[])},'Question field lost focus')
    if replace:
        shell('input','keycombination','KEYCODE_CTRL_LEFT','KEYCODE_A')
    shell('input','text',value.replace(' ','%s'))
    sleep(.3)
    if keyboard_fit:
        filled = read()
        capture_reply('evidence-keyboard')
        require('mInputShown=true' in shell('dumpsys','input_method'), 'Keyboard did not open')
        ime = re.search(r'type=ime frame=\[0,(\d+)\]\[1080,2400\] .*?visible=true',
                        shell('dumpsys','window','displays'))
        require(ime and 128 < int(ime[1]) < 2337, 'Cannot measure the keyboard inset')
        check_answer_bounds(filled,int(ime[1]))
        require(value == control(filled,'tutor-question').get('text'), 'Unexpected typed answer')
        return tap(filled,'ask-tutor')
    if 'mInputShown=true' in shell('dumpsys','input_method'):
        shell('input','keyevent','BACK')
        sleep(.5)
    filled = read()
    require(heard(filled,value),'Text entry failed')
    return tap(filled,'ask-tutor')


require(shell('getprop','ro.kernel.qemu') == '1', 'Expected an emulator')
require(shell('getconf','PAGE_SIZE') == '16384', 'Expected 16 KB pages')
require(shell('cmd','connectivity','airplane-mode') == 'enabled', 'Use airplane mode')
require(shell('settings','get','global','wifi_on') == '0', 'Disable Wi-Fi')
require(shell('pidof',APP), 'Launch the fresh app before testing')


def reveal(nodes, target, *, up=False, limit=2090, attempts=7):
    # A swipe can travel less while the emulator is under load. Stop as
    # soon as the target is usable, without relying on option order.
    for _ in range(attempts):
        for node in nodes:
            if target in (node.get('resource-id'), node.get('text','').strip()):
                if 180 < json.loads(node['center'])[1] < limit:
                    return nodes
        if up and ((args.review_evidence and target != 'My notebook & printing') or classroom_test):
            shell('input','swipe','505','770','505','1600','540')
        elif up:
            shell('input','swipe','490','315','490','2100','120')
        else:
            shell('input','swipe','505','1600','505','770','540')
        sleep(1)
        nodes = read()
    raise RuntimeError('Could not bring into view: ' + target)


def wait_for_print_preview():
    deadline = monotonic()+35
    while 'com.android.printspooler' not in shell('dumpsys','window','|','grep','mCurrentFocus'):
        require(monotonic()<deadline,'Android print preview did not open')
        sleep(1)
    print('Native print preview opened. Save and inspect the workbook on the disposable emulator.',flush=True)


def secondary_classroom():
    """Use the native course selectors, teaching prompts and activities."""
    nodes = welcome()
    require(not heard(nodes, 'Continue with a saved notebook'), 'Use a fresh installation')
    require('1080x2400' in shell('wm', 'size'), 'Use the Pixel 6 test display')

    if args.computing_screens:
        args.computing_screens.mkdir(mode=0o700)

    def press(label, *, up=False, limit=2090):
        nonlocal nodes
        nodes = tap(reveal(nodes, label, up=up, limit=limit), label)
        print('Selected', label, flush=True)

    def expect(fragment):
        require(heard(nodes, fragment), 'Missing ' + fragment)

    def ask(value):
        nonlocal nodes
        nodes = enter(reveal(nodes,'tutor-question'),value)
        nodes = reveal(nodes,'stage-board-label',up=True)

    def print_workbook():
        nonlocal nodes
        note = 'Synthetic workbook observation 726'
        touch(reveal(nodes,'course-response'),'course-response')
        sleep(.6)
        shell('input','text',note.replace(' ','%s'))
        if 'mInputShown=true' in shell('dumpsys','input_method'):
            shell('input','keyevent','BACK')
            sleep(.5)
        nodes = read()
        require(control(nodes,'course-response')['text'] == note,'Synthetic notes did not reach the course')
        print('Entered synthetic working before requesting the workbook.',flush=True)
        press('Print with my answers' if args.workbook_with_answers else 'Print course workbook')
        wait_for_print_preview()

    def method_choices(method, first=None):
        nonlocal nodes
        if first:
            nodes = reveal(nodes,first,limit=1720)
        expected = {method['answer'],method['alternative']}
        choices = [node.get('text','').strip() for node in nodes if node.get('text','').strip() in expected]
        require(len(choices)==2 and set(choices)==expected,'Missing the two method choices')
        return choices

    def prediction_check(lesson, index, england):
        discussion = lesson['coach']['discussion']
        check = discussion['test']
        prediction = discussion['prediction']
        practice = prediction['practice']
        evidence = prediction['evidence']
        press(f"{index+1}. {lesson['title']}")
        press('Check an AI claim')
        expect(check['claim'])
        ask(check['answer'])
        expect(prediction['prompt'])
        order = method_choices(prediction,prediction['answer'])
        wrong = prediction['alternative'] if england else '510 signups'
        ask(wrong)
        expect(prediction['clue'])
        require(not heard(nodes,prediction['reason']),'The first clue revealed the prediction explanation')
        ask(wrong)
        expect(practice['prompt'])
        require(not heard(nodes,practice['reason']),'The smaller example revealed the explanation')
        ask(practice['answer'])
        expect(practice['reason'])
        expect(prediction['prompt'])
        require(method_choices(prediction,order[0])==order,'The smaller example reordered the prediction')
        ask(prediction['answer'] if england else '360 signups')
        expect(evidence['prompt'])
        require(not heard(nodes,prediction['reason']),'The prediction revealed its explanation before the evidence')
        ask(evidence['alternative'])
        expect(evidence['clue'])
        require(not heard(nodes,evidence['reason']),'The evidence clue revealed the explanation')
        ask(evidence['answer'])
        expect(evidence['reason'])
        expect(prediction['reason'])
        print(lesson['title'], 'revised a prediction, kept its choice order and tested the evidence.',flush=True)

    def play_comparison(nodes, course_id, index, topic_index, pid):
        def expect_speaker(text, deadline):
            while not heard(read(),text):
                if monotonic() >= deadline:
                    raise TimeoutError('Missing Android playback status: '+text)
                sleep(.2)

        require(control(nodes,'stage-board-label')['text'].casefold() == 'maya · compare teaching approaches',
                'Comparison changed the active teacher')
        root = Path(__file__).resolve().parents[1]
        recordings = json.loads((root/'assets/lesson-voices/manifest.json').read_text())
        first,second = (recordings[f'c__{course_id}__{index}__approach_{topic_index}_{name}']['seconds']
                        for name in ('maya','daniel'))
        nodes = reveal(nodes,'hear-tutor')
        # Poll before checking AudioManager so we can catch short recordings.
        for attempt in range(3):
            wait_audio(pid,False)
            started = monotonic()
            touch(nodes,'hear-tutor')
            try:
                expect_speaker('Maya is reading aloud.',started+first)
            except TimeoutError:
                if attempt == 2:
                    raise
                print('Layout missed the opening speaker. Replaying the comparison.',flush=True)
                wait_audio(pid,False)
                nodes = reveal(read(),'hear-tutor')
                continue
            wait_audio(pid,True)
            expect_speaker('Daniel is reading aloud.',started+first+4)
            expect_speaker('Finished reading.',started+first+second+5)
            wait_audio(pid,False)
            break
        print(f'Maya then Daniel completed at {monotonic()-started:.2f}s.',flush=True)
        return read(),first,second

    press('welcome-skip')
    if args.everyday_comparisons:
        cases = [
            ('How much longer will my ice cube last if I wrap it in a cloth',
             'depends on the cloth', 'What if I time just the wrapped cube?', '12', 'Twelve minutes',
             '12 extra minutes in this trial', 'Use matching cubes on matching plates in the same room',
             'the wrap as the planned difference'),
            ('How is a mirror image different from an echo',
             'sound reaches your ears', 'What if I move away from the wall?', '8', 'Eight meters',
             'another 4 metres back to the bat', 'Make the same sound at two distances from the same wall',
             'compare when the echo returns'),
        ]
        for question,opening,prediction,bare,complete,result,method,worked in cases:
            press('open-teacher-stage',up=True)
            expect('Offline lesson guide')
            nodes = enter(reveal(nodes,'tutor-question'),question)
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(opening)
            press(prediction)
            press('Test my idea')
            require(not heard(nodes,result),'The worked quantity appeared before an answer')
            nodes = enter(reveal(nodes,'tutor-question'),bare)
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect('unit')
            require(not heard(nodes,result),'The tutor credited a unitless response')
            nodes = enter(reveal(nodes,'tutor-question'),complete)
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(result)
            press('Check my reasoning')
            press(method)
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(worked)
            print('Checked quantity and reasoning for',question,flush=True)
            press('stage-close',up=True)
        return
    if args.offline_reply_sources:
        press('open-teacher-stage')
        expect('Offline lesson guide')
        for question, response, source in [
            ('3.5 feet in inches', '42 inches', 'Calculation'),
            ('Why do bicycle tires have grooves', 'match those words to a written lesson', 'Offline guide'),
        ]:
            nodes = enter(reveal(nodes, 'tutor-question'), question)
            nodes = reveal(nodes, 'stage-board-label', up=True)
            expect(response)
            label = control(nodes, 'stage-board-label')['text']
            require(label.casefold().endswith(' · ' + source.casefold()),
                    'Unexpected offline source label ' + label)
            hidden = {'model-reply-note', 'open-claim-check', 'reply-claim-check', 'retry-tutor'}
            require(not any(node.get('resource-id') in hidden for node in nodes),
                    'An offline answer exposed local model controls')
            print('Offline reply matched', response, 'and showed its source', source, flush=True)
        return
    if args.science_coaching:
        def ask(value, expected):
            nonlocal nodes
            nodes = enter(reveal(nodes,'tutor-question'),value)
            expect(expected)
            print('Asked',value,'and saw',expected,flush=True)

        press('open-teacher-stage')
        expect('Offline lesson guide')
        ask('How does a violin make sound','vibrations')
        press('What does the finger change?')
        expect('towards the bridge')
        ask('I am not sure','Draw the vibrating stretch')
        require(not heard(nodes,'pitch rises'), 'Uncertainty revealed the explanation')
        ask('I do not know','30 cm')
        ask('Can I have a hint please','Compare the two gaps')
        press('Another way')
        expect('finger reached the bridge')
        require(not heard(nodes,'gap falls from'), 'Alternate clue revealed the worked answer')
        press('It gets shorter')
        expect('gap falls from 20 cm to 10 cm')
        expect('higher pitch')
        print('Offline uncertainty, comparison, teacher clue and worked correction passed',flush=True)
        return
    if args.primary_science or args.first_science or args.transfer_drafts or args.upper_chemistry:
        press('Review my learning')
        press('review-opt-in')
    press('school-courses')
    if args.transfer_drafts:
        england = args.transfer_drafts == 'england'
        title = 'Change from a pound' if england else 'Same path, different numbers'
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/pathways.json').read_text())
        course,index,lesson = next((course,i,lesson) for course in courses
                                   for i,lesson in enumerate(course['lessons']) if lesson['title'] == title)
        coach = lesson['coach']
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press(course['subject'])
        press(f'{index+1}. {title}')
        press('course-discuss')
        press('Check my method')
        press(coach['method']['answer'])
        press('New problem')
        expect(coach['transfer'])
        if args.stage_transfer_reader:
            reveal(nodes,'tutor-question')
            return
        correct,wrong = coach['transferAnswers'][0],coach['transferRetry'][0]['values'][0]
        for draft,replace in [('I think it is '+correct,False),('I got '+wrong+' is that right',True)]:
            nodes = enter(reveal(nodes,'tutor-question'),draft,replace=replace)
            # Returning focus to the draft can bring the Android keyboard back.
            if 'mInputShown=true' in shell('dumpsys','input_method'):
                shell('input','keyevent','BACK')
                sleep(.5)
                nodes = read()
            nodes = reveal(nodes,'tutor-status')
            expect('Your draft sounds tentative')
            require(not heard(nodes,'A review of this skill is'), 'Tentative answer changed review')
            nodes = reveal(nodes,'tutor-question',up=True)
            require(control(nodes,'tutor-question')['text'] == draft,'Tentative draft changed')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(coach['transfer'])
            print('Kept the question and editable draft:',draft,flush=True)
        nodes = enter(reveal(nodes,'tutor-question'),correct,replace=True)
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect('That result matches.')
        expect(coach['transferMethod']['prompt'])
        press(coach['transferMethod']['answer'])
        nodes = reveal(nodes,'teacher-review-note')
        expect('A review of this skill is planned for')
        print('An explicit result and method planned a review.',flush=True)
        return
    if args.upper_chemistry:
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/upper-chemistry.json').read_text())
        course = next(course for course in courses if course['path'] == args.upper_chemistry)
        england = course['path'] == 'england'
        index = 1 if england else 2
        lesson = course['lessons'][index]
        coach = lesson['coach']
        method = coach['method']
        topic = lesson['inquiries'][0]
        step = topic['practice'][0]
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press('Science')
        press('course-picker')
        press(course['title'])
        press(f"{index+1}. {lesson['title']}")
        if args.stage_chemistry_reader:
            press('My notebook & printing',up=True)
            press('save-progress')
            expect('Saved your place')
            return
        press('course-discuss')
        press('Check my method')
        choices = method_choices(method,method['answer'])
        ask('What happens to the mass of gas that leaves the container' if england
            else 'Why use the balanced equation before converting to grams')
        expect(topic['first'])
        require(not heard(nodes,coach['worked']),'Inquiry revealed the assigned solution')
        press('Compare with Daniel')
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect(topic['approaches']['Maya'])
        expect(topic['approaches']['Daniel'])
        pid = shell('pidof',APP)
        nodes, _, _ = play_comparison(nodes,course['id'],index,0,pid)
        press('Back to the explanation')
        press('Show me another way')
        press('Show me another way')
        press('Try it with numbers')
        value = str(step['answer'])+' grams'
        draft = 'Could it be '+value
        nodes = enter(reveal(nodes,'tutor-question'),draft)
        if 'mInputShown=true' in shell('dumpsys','input_method'):
            shell('input','keyevent','BACK')
            sleep(.5)
            nodes = read()
        nodes = reveal(nodes,'tutor-question')
        require(control(nodes,'tutor-question')['text'] == draft,'The tentative reply changed')
        nodes = reveal(nodes,'tutor-status')
        expect('Share one value')
        require(not heard(nodes,step['worked']),'A tentative reply revealed the working')
        mistake, clue = next(iter(step['retry'].items()))
        nodes = enter(reveal(nodes,'tutor-question'),mistake+' grams',replace=True)
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect(clue)
        require(not heard(nodes,step['worked']),'The retry revealed the working')
        ask(value)
        expect(step['worked'])
        require(not heard(nodes,'A review of this skill is planned'), 'Optional practice scheduled a review')
        press('Back to my question')
        expect(method['prompt'])
        require(method_choices(method,choices[0]) == choices,'Inquiry changed the method choices')
        print('Typed inquiry, paired teacher playback, editable draft, correction and choice order passed.',flush=True)
        press(method['answer'])
        press('New problem')
        expect(coach['transfer'])
        require(not heard(nodes,coach['worked']),'Transfer revealed the working')
        ask(coach['transferAnswers'][0])
        expect(coach['transferMethod']['prompt'])
        press(coach['transferMethod']['answer'])
        nodes = reveal(nodes,'teacher-review-note')
        expect('A review of this skill is planned for')
        require(shell('pidof',APP) == pid,'Classroom process changed during the check')
        print('A definite transfer result and method planned a review in the same installed session.',flush=True)
        return
    if args.upper_physical:
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/upper-physical.json').read_text())
        course = next(course for course in courses if course['path'] == args.upper_physical)
        england = course['path'] == 'england'
        lesson = course['lessons'][1]
        coach = lesson['coach']
        method = coach['method']
        practice = method['practice']
        claim = coach['discussion']['test']
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press('Science')
        press('course-picker')
        press(course['title'])
        if args.stage_circuit_reader:
            press(f"1. {course['lessons'][0]['title']}")
            press('My notebook & printing',up=True)
            press('save-progress')
            expect('Saved your place')
            return
        if args.physics_investigation:
            last = course['lessons'][2]
            press(f"3. {last['title']}")
            press('Try a practical investigation')
            nodes = reveal(nodes,'Check your investigation')
            line = last['practical']['worked'][0]
            require(not heard(nodes,line),'Worked comparison was visible before the learner opened it')
            press('Check your investigation')
            nodes = reveal(nodes,line)
            expect(line)
            press('Check your investigation',up=True)
            require(not heard(nodes,line),'Closing the worked comparison left it visible')
            print(last['title'],'revealed its worked comparison on request and hid it on close.',flush=True)
            if args.physics_workbook:
                press(f"1. {course['lessons'][0]['title']}",up=True)
                print_workbook()
            return
        press(f"2. {lesson['title']}")
        pid = shell('pidof',APP)
        press('Read activity aloud')
        expect('Playing the lesson recording')
        wait_audio(pid,True)
        press('Stop listening')
        wait_audio(pid,False)
        print('Played and stopped the embedded physics narration.',flush=True)
        press('course-discuss')
        press('Check my method')
        order = method_choices(method,method['answer'])
        press(method['alternative'],up=True)
        expect(method['clue'])
        require(not heard(nodes,method['reason']),'First clue revealed the worked method')
        press(method['alternative'],up=True)
        expect(practice['prompt'])
        require(not heard(nodes,practice['reason']),'Smaller problem revealed its solution')
        ask(practice['aliases']['answer'][0])
        expect(practice['reason'])
        expect(method['prompt'])
        require(method_choices(method,order[0])==order,'Smaller problem reordered the choices')
        print('A typed reply completed the smaller problem and restored the choice order.',flush=True)
        press(method['answer'],up=True)
        expect(method['reason'])
        press('New problem')
        expect(coach['transfer'])
        require(not heard(nodes,coach['worked']),'Transfer solution appeared before a response')
        ask('Check an AI claim')
        expect(claim['claim'])
        press(claim['alternative'],up=True)
        expect(claim['clue'])
        require(not heard(nodes,claim['reason']),'Claim clue revealed the explanation')
        press(claim['answer'],up=True)
        expect(claim['reason'])
        print(lesson['title'],'revised a method, kept its choice order and checked an AI claim.',flush=True)
        if args.physics_workbook:
            press('stage-close',up=True)
            press(f"1. {course['lessons'][0]['title']}",up=True)
            print_workbook()
        return
    if args.secondary_maths:
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/pathways.json').read_text())
        england = args.secondary_maths == 'england'
        if args.upper_maths:
            course_id = 'england-ks4-quadratics' if england else 'us-algebra1-growth'
        else:
            course_id = 'england-ks3-equations' if england else 'us-grade8-functions'
        course = next(course for course in courses if course['id'] == course_id)
        lesson = course['lessons'][0]
        coach = lesson['coach']
        method = coach['method']
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press(course['subject'])
        if england or args.upper_maths:
            press('course-picker')
            press(course['title'])
        if args.upper_maths:
            if args.maths_prediction:
                index = 2 if england else 1
                prediction_check(course['lessons'][index],index,england)
                return
            press(f"1. {lesson['title']}")
            if args.stage_arch_reader:
                press('My notebook & printing',up=True)
                press('save-progress')
                expect('Saved your place')
                return
            if args.maths_workbook:
                print_workbook()
                return
            press('course-discuss')
            figure = lesson['figure']
            step = coach['figureStep']
            press(step['label'])
            expect(step['prompt'])
            nodes = reveal(nodes,step['answer'],limit=1720)
            order = method_choices(step)
            press('Plot the readings',up=True)
            x,y = figure['rows'][-1]
            across,up = figure['columns']
            reading = f'Read across to {x} ({across}), then up to {y} ({up}).'
            press(f'Trace ({x}, {y}). {reading}')
            expect(reading)
            topic = lesson['inquiries'][0]
            ask(topic['questions'][0].rstrip('?'))
            expect(topic['first'])
            require(not heard(nodes,step['reason']),'Inquiry revealed the method explanation')
            press('Show me another way')
            expect(topic['approaches']['Maya'])
            press('Compare with Daniel')
            expect(topic['approaches']['Daniel'])
            pid = shell('pidof',APP)
            touch(reveal(nodes,'hear-tutor',limit=1650),'hear-tutor')
            wait_audio(pid,True)
            wait_audio(pid,False)
            nodes = read()
            expect('Finished reading.')
            press('Back to my question')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(step['prompt'])
            require(method_choices(step,order[0])==order,'Help changed the method choice order')
            nodes = reveal(nodes,reading,up=True)
            expect(reading)
            press(step['answer'])
            press('Try the original problem')
            press('Check my method')
            press(method['alternative'])
            expect(method['clue'])
            require(not heard(nodes,method['reason']),'Retry revealed the method explanation')
            press(method['answer'])
            press('New problem')
            expect(coach['transfer'])
            require(not heard(nodes,coach['worked']),'The new problem revealed its solution')
            press('Compare my working')
            expect(coach['worked'])
            print('Restored the plotted point and choice order, revised a method and opened worked transfer feedback.',flush=True)
            return
        if args.maths_evidence and england:
            lesson = course['lessons'][2]
            method = lesson['coach']['method']
            topic = lesson['inquiries'][1]
            press(f"3. {lesson['title']}")
            press('course-discuss')
            press('Check my method')
            expect(method['prompt'])
            choices = method_choices(method)
            ask(topic['questions'][0].rstrip('?'))
            expect('3x + 6 = 3x + 2')
            press('Show me another way')
            expect(topic['approaches']['Maya'])
            press('Compare with Daniel')
            expect(topic['approaches']['Maya'])
            expect(topic['approaches']['Daniel'])
            nodes, _, _ = play_comparison(nodes,course_id,2,1,shell('pidof',APP))
            press('Back to the explanation',up=True)
            ask('One solution and every value works')
            expect('can a different value of x make unequal fixed lengths match')
            require(not any(heard(nodes,result) for result in ('6 = 2','8 = 8')),
                    'Hint revealed a comparison answer')
            ask('No solutions and every value works')
            expect('Try two new workshop plans')
            ask('Every value works and no solutions')
            expect('so no value works')
            require(not heard(nodes,method['reason']),'Comparison revealed the original method explanation')
            press('Back to my question')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect(method['prompt'])
            require(method_choices(method)==choices,'Comparison reordered the original choices')
            print('Compared Maya and Daniel, played their recordings, checked two pairs of equations and restored the method.',flush=True)
            return
        if args.sensor_plots or args.maths_evidence:
            for step, lesson in enumerate(course['lessons'][1:],2):
                method = lesson['coach']['figureStep']
                press(f"{step}. {lesson['title']}",up=step > 2)
                press('course-discuss')
                press(method['label'])
                if args.maths_evidence:
                    expect(method['prompt'])
                    choices = method_choices(method)
                press('Plot the readings')
                minute,gallons = lesson['figure']['rows'][-1]
                coordinates = f'Read across to {minute} (Time in minutes), then up to {gallons} (Volume in gallons).'
                press(f'Trace ({minute}, {gallons}). {coordinates}')
                expect(coordinates)
                if args.maths_evidence:
                    ask('Does the plot prove a constant rate')
                    expect('average change per minute')
                    press('Show me another way')
                    expect('Both finish at 24 gallons')
                    ask('18 and 18' if step==2 else '12 and 18')
                    expect('the other pump adds no water' if step==2 else 'How many one-minute gains')
                    ask('18 and 12')
                    expect('Try a different log')
                    ask('24 and 20')
                    expect('20 gallons could occur')
                else:
                    ask('Can I divide the volume by the time')
                    expect('elapsed time between the same two readings')
                require(not heard(nodes,method['reason']),'Plot help revealed the method answer')
                press('Back to my question')
                nodes = reveal(nodes,'stage-board-label',up=True)
                expect(method['prompt'])
                if args.maths_evidence:
                    require(method_choices(method,choices[0])==choices,'Interval practice reordered the original choices')
                nodes = reveal(nodes,coordinates,up=args.maths_evidence)
                expect(coordinates)
                print(lesson['title'],coordinates,'and the restored method question passed.',flush=True)
                press('Close classroom view',up=True)
            return
        lesson_number = 3 if args.stage_sensor_reader else 1
        press(f"{lesson_number}. {course['lessons'][lesson_number-1]['title']}")
        if args.stage_maths_reader or args.stage_sensor_reader:
            press('My notebook & printing',up=True)
            press('save-progress')
            expect('Saved your place')
            return
        pid = shell('pidof',APP)
        press('Read activity aloud')
        expect('Playing the lesson recording')
        wait_audio(pid,True)
        press('Stop listening')
        wait_audio(pid,False)
        print('Played and stopped the embedded lesson narration.',flush=True)
        press('course-discuss')
        if not england:
            figure_step = coach['figureStep']
            press(figure_step['label'])
            nodes = reveal(nodes,lesson['figure']['caption'])
            expect('Distance in miles')
            expect('Cedar')
            expect('Pine')
            press(figure_step['alternative'])
            expect(figure_step['clue'])
            require(not heard(nodes,figure_step['reason']),'The table hint revealed the explanation')
            press(figure_step['answer'])
            expect(figure_step['reason'])
            press('Try the original problem')
            print('Function table heading, row labels and method feedback passed.',flush=True)
        press('Check my method')
        expect(method['prompt'])
        if args.algebra_followups:
            nodes = enter(reveal(nodes,'tutor-question'),'4x = 27')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect('One side stayed the same')
            press('Show me another way')
            expect('3n + 4 = 25')
            require(not heard(nodes,method['reason']),'A smaller example revealed the method answer')
            nodes = enter(reveal(nodes,'tutor-question'),'point five x equals two point five')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect('This equation keeps the same solution')
            press('Back to my question')
            expect(method['prompt'])
            print('Algebra comparison, decimal correction and return to the unfinished method passed.',flush=True)
        earlier = method['alternative'].lower()
        current = method['answer'].lower()
        revision = f'I first thought {earlier} but now I choose {current}'
        mixed = revision + f' or {earlier}'
        nodes = enter(reveal(nodes,'tutor-question'),mixed)
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect('Which step would you use now?')
        expect(method['prompt'])
        require(not heard(nodes,method['reason']),'The mixed reply was graded')
        nodes = enter(reveal(nodes,'tutor-question'),revision)
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect(method['reason'])
        press('New problem')
        expect(coach['transfer'])
        require(not heard(nodes,coach['worked']),'Transfer explanation appeared early')
        if args.algebra_followups:
            nodes = enter(reveal(nodes,'tutor-question'),'6x = 28')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect('One side stayed the same')
            nodes = enter(reveal(nodes,'tutor-question'),'Why')
            nodes = reveal(nodes,'stage-board-label',up=True)
            expect('For the new problem. Try a smaller example.')
            require(not heard(nodes,coach['worked']),'A smaller example revealed the transfer working')
            press('Back to my question')
            expect(coach['transfer'])
            print('The transfer follow-up kept the fresh problem open without its worked solution.',flush=True)
        press('Compare my working')
        nodes = reveal(nodes,'stage-board-label',up=True)
        expect(coach['worked'])
        print('Mixed and definite revisions, fresh problem and worked comparison passed.',flush=True)
        return
    comparison = args.teacher_comparison or args.evidence_teacher_comparison or args.matter_teacher_comparison
    if args.measurement_model or comparison or args.matter_workbook:
        root = Path(__file__).resolve().parents[1]
        evidence = bool(args.evidence_teacher_comparison)
        matter = bool(args.matter_teacher_comparison or args.matter_workbook)
        source = 'pathways.json' if evidence or matter else 'primary-foundations.json'
        courses = json.loads((root/'courses'/source).read_text())
        england = (args.measurement_model or comparison or args.matter_workbook) == 'england'
        if evidence:
            course_id = 'england-year6-evidence' if england else 'us-grade4-accounts'
        elif matter:
            course_id = 'england-year5-mixtures' if england else 'us-grade5-matter'
        else:
            course_id = 'england-year1-measure' if england else 'us-grade1-length'
        course = next(c for c in courses if c['id']==course_id)
        index = (0 if evidence else
                 next(i for i,l in enumerate(course['lessons']) if ('practical' if matter else 'measurementModel') in l))
        lesson = course['lessons'][index]
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press(course['subject'])
        press(f"{index+1}. {lesson['title']}")
        if args.matter_workbook:
            print_workbook()
            return
        if args.stage_evidence_reader or args.stage_measurement_reader or args.stage_matter_reader:
            press('My notebook & printing',up=True)
            press('save-progress')
            expect('Saved your place')
            return
        if evidence or matter:
            pid = shell('pidof',APP)
            press('Read activity aloud')
            expect('Playing the lesson recording')
            wait_audio(pid,True)
            press('Stop listening')
            wait_audio(pid,False)
            print('Played and stopped the embedded lesson narration.',flush=True)
        if matter:
            practical = lesson['practical']
            summary = 'Try a practical investigation'
            press(summary)
            nodes = reveal(nodes,practical['title'])
            expect(practical['title'])
            nodes = reveal(nodes,practical['table']['caption'])
            expect(practical['table']['columns'][1])
            press(summary,up=True)
            print('Opened the practical and found its results table.',flush=True)
        if comparison:
            topic_index = 0 if evidence or matter or england else 1
            topic = lesson['inquiries'][topic_index]
            original = lesson['coach']['method']['prompt']
            press('course-discuss')
            press('Check my method')
            expect(original)
            nodes = enter(reveal(nodes,'tutor-question'),topic['questions'][0].rstrip('?.'))
            nodes = reveal(nodes,'Compare with Daniel',up=True)
            expect(topic['first'])
            press('Compare with Daniel')
            expect(topic['approaches']['Maya'])
            expect(topic['approaches']['Daniel'])
            pid = shell('pidof',APP)

            nodes, first, second = play_comparison(nodes,course_id,index,topic_index,pid)
            nodes = reveal(nodes,'hear-tutor')
            restarted = monotonic()
            touch(nodes,'hear-tutor')
            wait_audio(pid,True)
            press('Back to my question',up=True)
            wait_audio(pid,False)
            require(monotonic()-restarted < first+second,'Playback finished before cancellation could be verified')
            expect(original)
            require(shell('pidof',APP)==pid,'Classroom process changed during the comparison')
            print('Stopped playback and restored the original method question.',flush=True)
            if evidence or matter:
                coach = lesson['coach']
                press(coach['method']['answer'])
                press('New problem')
                expect(coach['transfer'])
                require(not heard(nodes,coach['worked']),'Worked response appeared before the learner tried')
                nodes = enter(reveal(nodes,'tutor-question'),coach['discussion']['ideas'][0]['terms'][0])
                expect(coach['discussion']['ideas'][0]['ask'])
                print('Fresh transfer and a targeted discussion question passed.',flush=True)
                if matter:
                    press('Compare my working')
                    expect(coach['worked'])
                    print('Requested the worked transfer after discussing a detail.',flush=True)
            return
        model = lesson['measurementModel']
        press(model['actions'][0])
        expect(model['observations'][1])
        press(model['actions'][1])
        expect(model['observations'][0])
        print('Model observations matched in both states.',flush=True)
        pid = shell('pidof',APP)
        for state,stop in enumerate([model['actions'][0],'Stop listening']):
            nodes = reveal(nodes,'Hear the setup')
            wait_audio(pid,False)
            started = monotonic()
            touch(nodes,'Hear the setup')
            wait_audio(pid,True)
            # Playback adds a status line above the model. Read the current
            # accessibility bounds instead of reusing the idle coordinates.
            touch(read(),stop)
            wait_audio(pid,False)
            stopped = monotonic()-started
            length = recordings[f'c__{course_id}__{index}__measure_{state}']['seconds']
            require(stopped < length, f'Could not distinguish a stop from natural completion ({stopped:.2f}s of {length:.2f}s)')
            require(shell('pidof',APP)==pid,'Classroom process changed during playback')
            nodes = read()
            expect(model['observations'][1])
            expect('Hear the setup')
            print(f'{course["year"]} recording {state+1} started, then stopped by {stopped:.2f}s of {length:.2f}s.',flush=True)
        coach = lesson['coach']
        wrong = next(iter(coach['retry']))
        press(wrong)
        expect(coach['retry'][wrong])
        require(not heard(nodes,coach['reason']),'Worked reason appeared before revision')
        press('coach-why')
        expect(coach['rethink'][wrong])
        press(coach['answer'],up=True)
        expect(coach['method']['prompt'])
        press(coach['method']['answer'])
        expect(coach['method']['reason'])
        nodes = reveal(nodes,'transfer-task')
        expect(coach['transfer'])
        require(not heard(nodes,coach['worked']),'Worked transfer appeared before an attempt')
        print('Misconception, second clue, method and fresh transfer passed.',flush=True)
        press("2. "+course['lessons'][1]['title'],up=True)
        expect(course['lessons'][1]['title'])
        require(not heard(nodes,'Hear the setup'),'Model appeared in the next lesson')
        print('Leaving the lesson removed the model controls.',flush=True)
        return
    if args.stage_chart:
        press('course-path')
        press('US · California standards')
        press('course-stage')
        press('Grade 7')
        press('course-subject')
        press('Computing')
        press('3. Publish the rack report')
        press('course-discuss')
        expect('How many blocks should Tuesday have')
        return
    if args.explained_choice:
        def submit(text, expected):
            nonlocal nodes
            nodes = enter(reveal(nodes,'tutor-question'),text)
            expect(expected)
            print('Submitted',text,'and saw',expected,flush=True)

        press('course-path')
        press('US · California standards')
        press('course-stage')
        press('Grade 5')
        press('course-subject')
        press('Mathematics')
        press('2. Stack the layers')
        press('course-discuss')
        expect('What is its volume?')
        submit('Twelve cubic inches because I counted the cubes','Twelve cubes fill the bottom layer')
        require(not heard(nodes,'48 cubic inches'), 'Volume appeared before revision')
        submit('Why','Imagine taking off the bottom layer')
        submit('48 cubic inches','Which picture represents the volume')
        press('Equal layers of unit cubes',up=True)
        expect('Four layers of twelve inch cubes')
        press('New problem',up=True)
        expect('How deep is the water?')
        submit('Six cubic inches because I divided','Depth is a distance')
        require(not heard(nodes,'Six such layers'), 'Depth working appeared before revision')
        submit('Six inches','Keep the same water but double the base area')
        press('It halves',up=True)
        expect('Each inch now holds twice as much water')
        press('Compare my working',up=True)
        expect('Six such layers give 90 cubic inches')
        require(shell('cmd','connectivity','airplane-mode') == 'enabled' and
                shell('settings','get','global','wifi_on') == '0', 'Network settings changed')
        print('Offline volume and depth retries, second clue, method, variation and working passed',flush=True)
        return
    if args.primary_reading:
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/pathways.json').read_text())
        course = next(c for c in courses if c['id'] == args.primary_reading + '-ks1-english')
        england = args.primary_reading == 'england'
        step = 0 if england else 1
        lesson = course['lessons'][step]
        reading = lesson['coach']['reading']
        method = lesson['coach']['method']
        cases = json.loads((root/'docs/evaluation/primary-dialogue.json').read_text())
        opening, _, mistake, revision = cases[lesson['title']]
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press('English')
        press(f"{step+1}. {lesson['title']}")
        press('Read activity aloud')
        expect('Playing the lesson recording')
        press('Stop listening')
        press('course-discuss')
        expect(lesson['teach'])
        expect(lesson['try'])
        nodes = enter(reveal(nodes,'tutor-question'),opening.rstrip('?'))
        expect(reading['probe'])
        press('Explain it another way', up=True)
        expect(reading['follow'])
        nodes = enter(reveal(nodes,'tutor-question'),mistake)
        expect(reading['retry'])
        require(not heard(nodes,method['reason']), 'Worked answer appeared before revision')
        nodes = enter(reveal(nodes,'tutor-question'),revision)
        expect(reading['connect'])
        expect(method['prompt'])
        press(method['answer'], up=True)
        expect(method['reason'])
        require(shell('cmd','connectivity','airplane-mode') == 'enabled' and
                shell('settings','get','global','wifi_on') == '0', 'Network settings changed')
        print(course['year'], 'recording, passage, typed question, explanation, retry and reasoning passed',flush=True)
        return
    if args.primary_science or args.first_science:
        root = Path(__file__).resolve().parents[1]
        region = args.first_science or args.primary_science
        source = 'primary-foundations.json' if args.first_science else 'primary-physical.json'
        courses = json.loads((root/'courses'/source).read_text())
        course = next(course for course in courses if course['path']==region)
        index = 2 if args.first_science == 'england' else 1
        lesson = course['lessons'][index]
        coach = lesson['coach']
        method = coach['method']
        wrong = next(iter(coach['retry']))
        press('course-path')
        press('England · National Curriculum' if region=='england' else 'US · California standards')
        press('course-stage')
        press(course['year'])
        press('course-subject')
        press('Science')
        press(f"{index+1}. {lesson['title']}")
        press('Read activity aloud')
        expect('Playing the lesson recording')
        press('Stop listening')
        press('course-discuss')
        nodes = enter(reveal(nodes,'tutor-question'),wrong)
        expect(coach['retry'][wrong])
        require(not heard(nodes,coach['reason']),'Worked reason appeared before revision')
        tomorrow = int(shell('date','+%s'))+86400
        due = shell('date','-d','@'+str(tomorrow),'+%e-%b-%Y').strip().replace('-',' ')
        expect('A review of this skill is planned for '+due)
        print('Supported review due',due,flush=True)
        nodes = enter(reveal(nodes,'tutor-question'),'Why is that wrong')
        expect(coach['rethink'][wrong])
        nodes = enter(reveal(nodes,'tutor-question'),coach['answer'])
        expect(method['prompt'])
        require(not heard(nodes,method['reason']),'Method revealed before a choice')
        press(method['answer'],up=True)
        expect(method['reason'])
        press('New problem',up=True)
        expect(coach['transfer'])
        require(not heard(nodes,coach['worked']),'Transfer revealed before an attempt')
        print('Recording, two typed clues, revision and fresh transfer passed.',flush=True)
        press('stage-close',up=True)
        press('Try a practical investigation',up=True)
        expect(lesson['practical']['title'])
        press('Print course workbook')
        wait_for_print_preview()
        return
    if args.primary_investigation:
        england = args.primary_investigation == 'england'
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press('Year 4' if england else 'Grade 4')
        press('course-subject')
        press('Science')
        if england:
            press('course-picker')
            press('Test the sounds you hear')
        press('1. Find what is vibrating' if england else '1. Compare two runs of the same cart')
        if args.stage_investigation_reader:
            press('My notebook & printing',up=True)
            press('save-progress')
            expect('Saved your place')
            return
        press('course-discuss')
        press('Investigate together')
        press('Test a prediction')
        press('Try the model')
        press('check-lab-setup')
        snapshot = 'At the listening end' if england else 'All three runs'
        expect('Try '+snapshot)
        press('Before the tap' if england else 'First run only',up=True)
        press(snapshot)
        require(not heard(nodes,'check again.'),'Stale setup guidance')
        nodes = reveal(nodes,'teacher-science-observation')
        observation = ('The near and middle markers are back at their starts.' if england else
                       'Fast on smooth, 10, 9, 11 inches.')
        expect(observation)
        print('First observation:',observation,flush=True)
        press('check-lab-setup')
        expect('Which marker is still near the source?' if england else 'Find the shortest fast slide')

        def answer(text,expected,forbidden=None):
            nonlocal nodes
            nodes = enter(reveal(nodes,'tutor-question'),text)
            expect(expected)
            require(not forbidden or not heard(nodes,forbidden),'Worked explanation appeared before revision')
            print('Teacher reply:',expected,flush=True)

        reason = ('The disturbance passes through the air' if england else
                  'On the smooth surface, the shortest fast slide was 9 inches')
        answer('The same air reached the listener' if england else 'The slow and fast distances overlap',
               'Follow just the marker labelled Near' if england else 'Compare the shortest fast slide',
               reason)
        answer('The near marker is back at its start' if england else 'All three fast runs went farther',reason)
        press('Teach it back',up=True)
        press('Test my reasoning',up=True)
        press('Try the model',up=True)
        press('Air' if england else 'Smooth throughout')
        press('Empty space' if england else 'Switch after slow runs')
        nodes = reveal(nodes,'teacher-science-observation')
        observation = ('Nothing vibrates at the listening end.' if england else 'Fast on rough, 4, 3, 4 inches.')
        expect(observation)
        print('Changed observation:',observation,flush=True)
        reason = ('There is no material in the gap to carry the disturbance' if england else
                  'Both the arrival speed and the surface under the block changed')
        answer('The tap still reaches the listening end as sound' if england else 'Only speed can explain the difference',
               'What material is there to pass its vibration along?' if england else 'Did the block slide on the same surface',
               reason)
        answer('No sound reaches the listening end' if england else 'This comparison cannot isolate speed',reason)
        press('Back to the lesson question',up=True)
        expect('Press one end of a ruler' if england else 'The same toy cart rolls into the same foam block')
        require(not heard(nodes,'Reset experiment'),'Experiment remained on the lesson question')
        require(shell('cmd','connectivity','airplane-mode') == 'enabled' and
                shell('settings','get','global','wifi_on') == '0', 'Network settings changed')
        print('Offline model, typed revisions, worked comparison and return passed.',flush=True)
        return
    if args.energy:
        england = args.energy == 'england'
        press('course-path')
        press('England · National Curriculum' if england else 'US · California standards')
        press('course-stage')
        press('Key Stage 4' if england else 'High school')
        press('course-subject')
        press('Science')
        if england:
            press('2. Compare two cooling trials')
        press('Try a practical investigation')
        expect('Compare two cups as they warm' if england else 'Test a prediction about mixing water')
        # A wrapping HTML label focuses its own input. Navigate between
        # decimal fields with Android's keyboard rather than screen positions.
        caption = 'Smallest thermometer step in degrees'
        nodes = reveal(nodes,caption,limit=2050,attempts=11)
        label_y = json.loads(control(nodes,caption)['center'])[1]
        fields = [node for node in nodes if node.get('class')=='android.widget.EditText'
                  and json.loads(node['center'])[1]>label_y]
        require(fields,'Thermometer input is not visible below its label')
        field = min(fields,key=lambda node:json.loads(node['center'])[1])
        x,y = json.loads(field['center'])
        shell('input','tap',str(x),str(y))
        sleep(.6)
        values = ['0.5','27','18','20','18','24','27','19','21.1','19.2','24.2'] if england else [
            '1','100','100','16','22','20','100','100','16','22','19.5','200','100','15','24','17.5']
        for index,value in enumerate(values):
            if index:
                shell('input','keyevent','TAB')
                sleep(.25)
            shell('input','text',value)
        if 'mInputShown=true' in shell('dumpsys','input_method'):
            shell('input','keyevent','BACK')
            sleep(.4)
        nodes = read()
        press('Compare readings')
        expect('supports slower warming' if england else 'Third mix. Ideal prediction about 18 degrees')
        print('Entered the trial readings and checked the offline calculation.',flush=True)
        press('Print course workbook')
        deadline = monotonic()+35
        while 'com.android.printspooler' not in shell('dumpsys','window','|','grep','mCurrentFocus'):
            require(monotonic()<deadline,'Android print preview did not open')
            sleep(1)
        print('Native print preview opened. Inspect and dismiss it on the disposable emulator.',flush=True)
        return
    if args.fraction_lines:
        press('course-path')
        press('US · California standards')
        press('course-stage')
        press('Grade 3')
        press('course-subject')
        press('Mathematics')
        press('course-picker')
        press('Mark a park trail')

        pid = shell('pidof', APP)
        for title, marker, distance, whole in (
            ('1. Make equal steps', 'A', '1 step', 4),
            ('2. Locate a trail marker', 'T', '4 equal steps', 6),
            ('3. Give one spot two names', 'Q', '4 equal steps', 8),
        ):
            press(title, up=True)
            nodes = reveal(nodes, 'Read activity aloud')
            touch(nodes, 'Read activity aloud')
            wait_audio(pid, True)
            nodes = read()
            expect('Playing the lesson recording.')
            press('Stop listening', up=True)
            wait_audio(pid, False)
            press('Trace to ' + marker)
            status = f'Marker {marker} is {distance} from 0. The whole line has {whole} equal steps.'
            expect(status)
            print(status, flush=True)

        press('course-discuss')
        ask('Are 3/6 and 4/8 equal on this number line?')
        expect('They land at the same point. Each fraction reaches halfway along the same whole.')
        print('The written comparison named the common halfway point.', flush=True)
        # Reopen at the same lesson to check the hint without a worked answer
        # already on the board.
        press('stage-close', up=True)
        press('course-discuss')
        ask('Give me a clue: Are 3/6 and 4/8 equal?')
        expect('How could you mark both fractions from zero on two lines with the same whole?')
        require(not heard(nodes, 'Each fraction reaches halfway'), 'The hint revealed the worked result')
        print('Recorded narration, three native traces, the comparison and an open hint passed.', flush=True)
        press('stage-close', up=True)
        press('My notebook & printing', up=True)
        press('save-progress')
        expect('Saved your place')
        return
    if args.fractions:
        press('course-stage')
        press('Key Stage 2 / US elementary')
        press('course-subject')
        press('Mathematics')
        press('course-picker')
        press('Share one whole')
        press('course-discuss')
        press('Check my method')
        expect('A ribbon is split into six equal lengths')
        nodes = enter(reveal(nodes,'tutor-question'),'Three because the word half means shade two lengths')
        expect('What does the two in one half count')
        require(not heard(nodes,'The other three cover the same length'), 'Early worked answer')
        press('Both halves have the same number of lengths.')
        expect('The other three cover the same length')
        press('Try a new example')
        expect('Twenty equal spaces fill a tray')
        press('5')
        press('I shared the whole tray into four groups.')
        expect('Each group contains five spaces')
        press('Compare my working')
        expect('Four eighths cover exactly half')
        print('Typed misconception, correction, fresh transfer and worked original passed',flush=True)
        return
    if args.number_reasoning:
        press('course-stage')
        press('Key Stage 2 / US elementary')
        press('course-subject')
        press('Mathematics')
        press('course-discuss')
        press('Check my method')
        expect('How many tens')
        nodes = enter(reveal(nodes,'tutor-question'),'Ten because each ten is worth one')
        expect('Label one rod')
        require(not heard(nodes,'A hundred tens would make a thousand'), 'Early worked answer')
        press('Each ten is worth ten ones')
        expect('A hundred tens would make a thousand')
        press('Try a new example')
        expect('At 399')
        press('Let me explain')
        press('All three')
        expect('Which reason supports it')
        press('Only the ones can carry')
        expect('Build 399 from bundles')
        press('Both the ones and tens are full')
        expect('Ten ones carry into the tens')
        press('Compare my working')
        expect('Ten hundreds make 1000')
        print('Typed misconception, correction, new example, reason revision and worked answer passed',flush=True)
        return
    if args.science_inquiry in ('shadows','rescue'):
        shadow = args.science_inquiry == 'shadows'
        press('course-path')
        press('England · National Curriculum' if shadow else 'US · California standards')
        press('course-stage')
        press('Year 3' if shadow else 'Grade 3')
        press('course-subject')
        press('Science')
        press('3. Trust the stage notes' if shadow else '3. Write the game challenge')
        press('course-discuss')
        press('Investigate together')
        press('Test a prediction')
        press('Try the model')
        press('check-lab-setup')
        expect('Try 6 cm' if shadow else 'Try Marks 3 to 5')
        press('4 cm' if shadow else 'Marks 1 to 3',up=True)
        press('6 cm' if shadow else 'Marks 3 to 5')
        require(not heard(nodes,'check again.'),'Stale guidance after changing the model')
        press('check-lab-setup')
        expect('Note this shadow height' if shadow else 'Check each end of the boat')
        press('Equal heights' if shadow else 'No point',up=True)
        expect('Both shadows measure 12 cm' if shadow else 'one end is still outside')
        press('Teach it back')
        press('Test my reasoning')
        expect('test distance alone' if shadow else 'any part rule')
        claim = ('Keep it fixed because I should change both settings' if shadow else
                 'It earns a point because the whole boat has to fit')
        nodes = enter(reveal(nodes,'tutor-question'),claim)
        expect('how could you tell which change' if shadow else 'judging the same finish')
        print('Checked explanation:',claim,flush=True)
        press('Compare with the explanation')
        expect('Use one card and move it' if shadow else 'The strips overlap')
        press('Back to the lesson question')
        expect('What pattern do all' if shadow else 'Which goal could the team')
        require(not heard(nodes,'Reset experiment'),'Model remained open')
        print('Setup, prediction, typed reason, worked comparison and return passed')
        return
    press('course-path')
    press('England · National Curriculum')
    press('course-stage')
    press('Key Stage 3')
    press('course-subject')
    if args.science_inquiry:
        press('Science')
        press('1. The late light club')
        press('course-discuss')
        expect('which month could the club')
        press('Investigate together')
        expect('Moving a clock')
        press('Test a prediction')
        expect('Move sunrise')
        press('Try the model')
        press('07:00')
        press('08:00')
        nodes = reveal(nodes, 'teacher-science-observation')
        expect('1 hour shorter')
        press('18:00')
        press('19:00')
        expect('intervals are equal')
        press('check-lab-setup')
        expect('Compare the widths')
        press('An extra hour of daylight', up=True)
        expect('Trace the morning')
        press('The same daylight interval')
        expect('both span eleven hours')
        press('Teach it back')
        expect('Cover the readings')
        press('See the explanation')
        press('Back to the lesson question')
        expect('which month could the club')
        require(not heard(nodes,'Reset experiment'), 'Model remained open')
        print('Daylight prediction, changed settings, revision, teach-back and return passed')
        return
    press('Computing')
    press('3. Carry to the next light')
    if args.teacher_panels:
        def submit(text,expected):
            nonlocal nodes
            nodes = enter(reveal(nodes,'tutor-question'),text)
            expect(expected)
            print('Submitted',text,'and saw',expected,flush=True)

        press('course-discuss')
        press('Try my own lights')
        expect('change 0101 to 1001')
        press('Add the rows')
        expect('Add 0101 and 1001')
        submit('What if I add 1111 and 0001','Will any column send a carry')
        press('No',up=True)
        expect('Check again')
        require(not heard(nodes,'makes 10000'), 'Overflow revealed on first miss')
        press('Yes')
        expect('makes 10000')
        expect('only 0000')
        capture_reply('lamp-carry')
        press('Back to my question')
        expect('Add the binary patterns')
        press('stage-close',up=True)
        print('Offline binary question, carry, correction and return passed',flush=True)

        press('course-path',up=True)
        press('US · California standards')
        press('course-stage')
        press('Grade 7')
        press('course-subject')
        press('Computing')
        press('2. Repair a double scan')
        press('course-discuss')
        press('Build a gate log')
        press('Resend')
        expect('P, Q, P, R, R')
        submit('5 crossings','That counts messages')
        require(not heard(nodes,'3 crossings from 5 rows'), 'Crossing count revealed on first miss')
        submit('3 crossings','3 crossings from 5 rows')
        capture_reply('gate-log')
        press('Chart these crossings',up=True)
        expect('Show 3 bikes at 2 bikes per block')
        submit('6 blocks','That multiplies')
        submit('one and a half blocks','Draw 1.5 blocks')
        submit('What about four bikes per block','Use a sample of 3 bikes')
        submit('three quarters','new key gives 0.75 blocks')
        capture_reply('gate-scale')
        press('Back to my question',up=True)
        expect('The log shows codes')
        require(shell('cmd','connectivity','airplane-mode') == 'enabled' and
                shell('settings','get','global','wifi_on') == '0', 'Network settings changed')
        print('Offline scanner, duplicate, fractional bars, follow-up and return passed',flush=True)
        return
    press('0110')
    expect('last digit changed')
    press('1000')
    expect('What do two units')
    require(not heard(nodes, 'Full sum'), 'Experiment answer shown too early')
    press('A single unit one place to the right')
    expect('Which direction doubles')
    press('A single unit one place to the left')
    expect('Seven plus one makes eight')
    press('Follow each carry')
    for fragment in ['so far 1.', 'so far 01.', 'so far 001.', 'Full sum 10001. Display 0001.']:
        press('Next column', limit=1490)
        expect(fragment)
    capture_reply('overflow')
    press('Reset addition')
    expect('Ready for the ones column')
    print('Carry, revision, overflow and reset passed', flush=True)
    press('course-path', up=True)
    press('US · California standards')
    press('course-stage')
    press('Grade 7')
    press('course-subject')
    press('Computing')
    press('2. Repair a double scan')
    press('4 crossings')
    expect('Four rows appear in the log')
    press('3 crossings')
    expect('Why group rows')
    press('Different events can share a minute')
    expect('The distinct codes')
    press('Group the scanner log')
    press('Group by minute', limit=1480)
    expect('2 minutes')
    press('Group by event code')
    expect('3 event codes')
    capture_reply('scans')
    print('Repeated scan, revision and grouping passed', flush=True)
    press('course-claim')
    expect('same minute must be duplicates')
    if args.smaller_examples:
        press('Discard every later row in that minute')
        expect('Can two riders enter side by side')
        press('Discard every later row in that minute')
        expect('Two messages both show K')
        require(not heard(nodes, 'Separate crossings get separate codes'), 'Claim solution shown early')
        press('Two')
        expect('What is unique to each event')
        press('Two')
        expect('Imagine a message sent again')
        capture_reply('claim-practice')
        press('One')
        expect('Both messages identify the same crossing')
        expect('same minute must be duplicates')
        require(not heard(nodes, 'Equal times alone'), 'Claim solution shown on return')
        print('Smaller claim example, second clue and return passed', flush=True)
    press('Check the event codes before dropping a row')
    expect('Predict what a delayed message')
    press('Three crossings')
    expect('two rows that share a code')
    press('Two crossings')
    expect('Which detail links')
    press('The minute repeats')
    expect('Compare the letters')
    if args.smaller_examples:
        press('The minute repeats')
        expect('It logs R and S')
        require(not heard(nodes, 'P occurs twice'), 'Reason shown early')
        press('Yes, the times match')
        expect('A copy keeps its original code')
        press('Yes, the times match')
        expect('Pretend you press a copy button')
        capture_reply('evidence-practice')
        if args.keyboard_fit:
            check_answer_bounds(nodes,2337)
            nodes = enter(nodes,'no',keyboard_fit=True)
        else:
            nodes = enter(reveal(nodes,'tutor-question'), 'no')
        expect('R and S are different codes')
        expect('Which detail links')
        require(not heard(nodes, 'P occurs twice'), 'Reason shown on return')
        capture_reply('evidence-return')
        print('Smaller evidence example, typed correction and return passed', flush=True)
    press('The event code repeats')
    expect('P occurs twice and Q once')
    capture_reply('prediction')
    press('Back to our discussion')
    expect('The log shows D at 8:01, E at 8')
    print('Prediction, revision and return to discussion passed', flush=True)


if classroom_test:
    secondary_classroom()
    raise SystemExit(0)


def review_cycle():
    """Exercise a delayed lesson on a disposable Pixel 6 AVD."""
    part = args.upper_review_part
    start = welcome() if part in (None,'coach') else None
    if start is not None:
        require(not heard(start, 'Continue with a saved notebook'), 'Use a clean installation')
    require('1080x2400' in shell('wm', 'size'), 'Use the Pixel 6 test display')
    clock = int(shell('date', '+%s'))
    started = monotonic()
    automatic = shell('settings', 'get', 'global', 'auto_time')
    require(automatic in ('0', '1'), 'Unknown automatic clock setting')

    def pick(nodes, label):
        # A native select dialog can appear after the first WebView snapshot.
        # Wait for its option without tapping the selector a second time.
        deadline = monotonic() + 12
        while not any(item.get('text', '').strip() == label for item in nodes):
            require(monotonic() < deadline, 'Missing dialog option ' + label)
            sleep(.3)
            nodes = read()
        return tap(nodes, label)

    def save():
        menu = tap(reveal(read(), 'My notebook & printing', up=True, limit=1360), 'My notebook & printing')
        saved = tap(menu, 'save-progress')
        require(heard(saved, 'Saved your place'), 'Notebook save failed')
        sleep(2)

    def set_day(day):
        target = clock + day * 86400
        shell('cmd', 'alarm', 'set-time', str(target * 1000))
        require(abs(int(shell('date', '+%s')) - target) < 30, 'Emulator clock did not change')

    def visit(day):
        shell('am', 'force-stop', APP)
        set_day(day)
        shell('am', 'start', '-W', '-n', APP + '/.MainActivity')
        expected = 'Review my learning · 1 due'
        deadline = monotonic() + 60
        while True:
            nodes = read()
            if any(item.get('text','').strip() == expected for item in nodes):
                break
            require(monotonic() < deadline, 'Missing saved due review on day ' + str(day))
            sleep(1)
        panel = tap(nodes, expected)
        return tap(reveal(panel, 'review-start', limit=1550), 'review-start')

    def choose(nodes, answer, spoken=None):
        for attempt in range(2):
            for item in nodes:
                label = item.get('text', '').strip()
                if re.sub(r'^Option [123]\. ', '', label) in (answer, spoken):
                    return tap(nodes, label)
            if not attempt:
                nodes = reveal(nodes,'review-options',limit=1800)
        raise RuntimeError('Missing review option ' + answer)

    def submit(nodes, text, replace=False, field='review-writing', action='Check my reason'):
        active = tap(reveal(nodes, field), field)
        require('focused' in {s.lower() for s in control(active,field).get('state',[])}, 'Review field lost focus')
        sleep(.6)
        require('mInputShown=true' in shell('dumpsys', 'input_method'), 'No review keyboard')
        if replace:
            shell('input', 'keycombination', 'KEYCODE_CTRL_LEFT', 'KEYCODE_A')
        shell('input', 'text', text.replace(' ', '%s'))
        shell('input', 'keyevent', 'BACK')
        sleep(.6)
        filled = read()
        require(control(filled, field)['text'] == text, 'Incorrect review draft')
        return tap(reveal(filled, action), action)

    def work_through(nodes):
        draft = '10+10+5+20=40'
        retry = submit(nodes, draft)
        require(heard(retry,'Group the two tens first'), 'No arithmetic hint')
        nodes = tap(reveal(retry,'review-work'),'review-work')
        require(heard(nodes,'Before the extra coin'), 'Missing intermediate question')
        for amount, expected in [('20','too low'), ('30','too high'), ('25','That step fits')]:
            nodes = submit(nodes,amount,amount!='20','review-reply','Send to teacher')
            message = control(nodes,'review-clue')['text']
            require(expected in message and not heard(nodes,'Try again tomorrow'),message)
            print('Subtotal',amount,message,flush=True)
        back = 'Back to my reason'
        nodes = tap(reveal(nodes,back),back)
        require(control(nodes,'review-writing')['text']==draft, 'Original draft changed')
        return submit(nodes,'10+10+5+20=45',True)

    def explore(nodes):
        draft = 'Can a sundial work at night'
        nodes = submit(nodes, draft)
        require('counts as help' in control(nodes,'review-clue')['text'], 'Missing schedule warning')
        launch = 'Explore “A sundial after dark”'
        # The due card stays open across a clock correction. Refusing help
        # must leave both the draft and the investigation available to retry.
        set_day(0)
        nodes = tap(reveal(nodes, launch), launch)
        notice = control(nodes, 'review-feedback')['text']
        require('This review is due on' in notice and 'Check the date on your device' in notice,
                'No date recovery guidance: ' + notice)
        require(not heard(nodes, 'direct sunlight'), 'Started investigation before due date')
        print('Date moved back:', notice, flush=True)
        # The original writing field is hidden during the detour. Verify its
        # exact contents below, once Back to my reason makes it visible again.
        control(nodes, 'Back to my reason')
        set_day(1)
        nodes = tap(reveal(nodes, launch), launch)
        require(not heard(nodes, 'Check the date on your device'), 'Date warning did not clear')
        require('direct sunlight' in control(nodes,'review-clue')['text'], 'Missing introduction')

        def send(nodes, text, replace=False):
            tap(reveal(nodes, 'review-reply'), 'review-reply')
            sleep(.6)
            require('mInputShown=true' in shell('dumpsys', 'input_method'), 'No science keyboard')
            if replace:
                shell('input', 'keycombination', 'KEYCODE_CTRL_LEFT', 'KEYCODE_A')
            shell('input', 'text', text.replace(' ', '%s'))
            shell('input', 'keyevent', 'BACK')
            sleep(.6)
            nodes = read()
            require(control(nodes, 'review-reply')['text'] == text, 'Incorrect science reply')
            return tap(reveal(nodes, 'Send to teacher'), 'Send to teacher')

        nodes = send(nodes, 'Can you help me')
        require('moving the lamp' in control(nodes,'review-clue')['text'], 'Missing simpler explanation')
        nodes = send(nodes, 'What about moonlight')
        prediction = control(nodes, 'review-clue')['text']
        require('Bright moonlight' in prediction, 'Lost follow-up')
        nodes = send(nodes, 'Maybe both')
        require(control(nodes, 'review-reply')['text']=='Maybe both', 'Unmatched reply lost')
        require(control(nodes, 'review-clue')['text']==prediction, 'Unclear reply advanced')
        require(heard(nodes,'I need a clue'), 'Missing recovery guidance')
        nodes = send(nodes, 'I am unsure about this', replace=True)
        require('incoming moonlight' in control(nodes,'review-clue')['text'], 'Missing hint')
        require(not heard(nodes, 'orbit around Earth'), 'Prediction answer leaked')
        nodes = send(nodes, 'No')
        require('orbit around Earth' in control(nodes,'review-clue')['text'], 'Missing correction')
        print('Typed simplification, follow-up, unclear reply, replacement, hint and correction passed.',flush=True)
        for label, fragment in [
            ('Say it simply', 'Tomorrow night'),
            ('More detail', 'orbit around Earth'),
            ('Could I use a lamp?', 'opposite side'),
            ('Give me choices', 'blocked light'),
            ('It would switch sides', 'away from the lamp'),
            ('Test my idea', 'Which way'),
            ('West', 'Trace the light'),
            ('East', 'just east of the post'),
        ]:
            nodes = tap(reveal(nodes, label), label)
            clue = control(nodes, 'review-clue')['text']
            require(fragment in clue, 'Unexpected investigation step ' + clue)
            require(not heard(nodes, 'Add it to both tens'), 'Coin solution leaked')
            require(not heard(nodes, 'That reasoning fits'), 'Investigation graded a coin answer')
            print('Investigation:', clue, flush=True)
        nodes = tap(reveal(nodes, 'Back to my reason'), 'Back to my reason')
        if 'mInputShown=true' in shell('dumpsys', 'input_method'):
            shell('input', 'keyevent', 'BACK')
            sleep(.6)
            nodes = read()
        require(control(nodes, 'review-writing')['text'] == draft, 'Original question lost')
        return submit(nodes, 'I add up all four coins', replace=True)

    def reflect(nodes):
        draft = 'I am looking for the amount I lack'
        nodes = submit(nodes, draft)
        for label, expected in [('Try another way', 'What was your first guess?'),
                                ('Try with a partner', 'Which part helped them follow your thinking?')]:
            require(not heard(nodes, 'Add it to both tens'), 'Reason exposed before revision')
            nodes = tap(reveal(nodes, label), label)
            clue = control(nodes, 'review-clue')['text']
            require(expected in clue, 'Unexpected reflection ' + clue)
            require(control(nodes, 'review-writing')['text'] == draft, 'Draft lost during reflection')
            print('Reflection:', clue, flush=True)
        return submit(nodes, 'I add up all four coins', replace=True)

    def check_date(nodes, day):
        # Android formats the calendar date using the device's local time.
        date = shell('date', '-d', '@' + str(clock + day * 86400), '+%e-%b-%Y')
        expected = date.strip().replace('-', ' ')
        # After typing, WebView may keep the feedback in view with the date
        # above the viewport. Scroll back in short steps to avoid skipping it.
        for _ in range(4):
            if any(node.get('resource-id') == 'review-state' for node in nodes):
                break
            shell('input', 'swipe', '505', '770', '505', '1430', '620')
            sleep(.6)
            nodes = read()
        actual = control(nodes, 'review-state')['text']
        require(expected in actual, 'Expected ' + expected + ', got ' + actual)
        print(actual, flush=True)

    def evidence(paths):
        root = Path(__file__).resolve().parents[1]
        courses = json.loads((root/'courses/pathways.json').read_text())
        course = next(c for c in courses if c['id']==args.review_evidence+'-ks1-english')
        england = args.review_evidence=='england'
        index = 0 if england else 1
        lesson = course['lessons'][index]
        reading = lesson['coach']['reading']
        nodes = pick(paths,'England · National Curriculum' if england else 'US · California standards')

        def press(label, up=False):
            nonlocal nodes
            nodes = tap(reveal(nodes,label,up=up),label)
            print('Selected',label,flush=True)

        for field,label in [('course-stage',course['year']),('course-subject','English')]:
            press(field)
            nodes = pick(nodes,label)
        press(f"{index+1}. {lesson['title']}")
        press('course-discuss')
        press('teacher-game')
        hunt = reading['hunt']
        question = 'Is it '+hunt['answer']+' because '+hunt['why']['reasons']['answer'][0]
        nodes = enter(reveal(nodes,'tutor-question'),question)
        require(heard(nodes,hunt['askAnswer']) and heard(nodes,hunt['prompt']), 'Missing discussion cue')
        require(not heard(nodes,hunt['explain']), 'Question revealed the explanation')
        print('Discussed',question,flush=True)
        press(hunt['answer'],up=True)
        press(hunt['why']['answer'])
        press('Try the same skill')
        fresh = reading['nextHunt']
        require(heard(nodes,fresh['guide']), 'Discussion did not carry over')
        press(fresh['answer'])
        require(not heard(nodes,'A review of finding evidence'), 'Scheduled before the reason')
        press(fresh['why']['answer'])
        require(heard(nodes,fresh['explain']), 'Missing passage explanation')
        require(heard(nodes,'A review of finding evidence'), 'Missing evidence review notice')
        press('stage-close',up=True)
        save()
        review = reading['review']
        nodes = visit(1)
        require(control(nodes,'review-prompt')['text']==review['prompt'], 'Wrong delayed passage')
        print('Day one',review['prompt'],flush=True)
        step = choose(nodes,review['answer'])
        why = review['reasoning']
        require(heard(step,why['prompt']), 'Missing review reason')
        retry = choose(step,why['alternative'])
        require(heard(retry,why['probe']) and not heard(retry,review['explanation']), 'Missing reason probe')
        result = choose(retry,why['answer'])
        feedback = control(result,'review-feedback')['text']
        require(review['explanation'] in feedback and 'tomorrow' in feedback,feedback)
        print(feedback,flush=True)
        check_date(result,2)
        save()
        again = visit(2)
        require(control(again,'review-prompt')['text']==review['alternate']['prompt'], 'Rotation failed')
        require(shell('cmd','connectivity','airplane-mode')=='enabled' and
                shell('settings','get','global','wifi_on')=='0','Network settings changed')
        print('Day two',review['alternate']['prompt'],flush=True)

    def guided_cycle(paths):
        region = args.review_english or args.review_primary or args.review_physics
        english = bool(args.review_english)
        physics = bool(args.review_physics)
        source_name = 'upper-physical.json' if physics else 'pathways.json' if english else 'primary-physical.json'
        source = Path(__file__).resolve().parents[1]/'courses'/source_name
        courses = json.loads(source.read_text())
        if english:
            course = next(c for c in courses if c['id']==region+'-ks4-english')
        else:
            course = next(c for c in courses if c['path']==region)
        index = 2 if physics else 0 if english else 1
        lesson = course['lessons'][index]
        review, coach = lesson['review'], lesson['coach']
        label = 'England · National Curriculum' if region=='england' else 'US · California standards'
        nodes = pick(paths,label)
        for field,option in [('course-stage',course['year']),('course-subject',course['subject'])]:
            nodes = pick(tap(reveal(nodes,field),field),option)
        if physics:
            nodes = pick(tap(reveal(nodes,'course-picker'),'course-picker'),course['title'])
        title = f"{index+1}. {lesson['title']}"
        nodes = tap(reveal(nodes,title),title)
        nodes = tap(reveal(nodes,'course-discuss'),'course-discuss')
        wrong = next(iter(coach['retry']))
        nodes = enter(reveal(nodes,'tutor-question'),wrong)
        require(heard(nodes,coach['retry'][wrong]),'Missing targeted clue')
        require(heard(nodes,'A review of this skill is planned for'),'Missing supported practice review')
        if physics:
            shell('input','keyevent','KEYCODE_ESCAPE')
        else:
            tap(reveal(nodes,'stage-close',up=True),'stage-close')
        save()

        nodes = visit(1)
        require(control(nodes,'review-prompt')['text']==review['prompt'],'Wrong first delayed question')
        print('Day 1:',review['prompt'],flush=True)
        written = not english or region=='us'
        if written:
            nodes = tap(reveal(nodes,'review-first'),'review-first')
        nodes = choose(nodes,review['answer'])
        draft = 'I need another observation'
        if written:
            nodes = submit(nodes,draft)
        example = review['example']
        if args.stage_physics_review_reader:
            reveal(nodes,'review-example')
            print('Guided example control is ready for TalkBack.',flush=True)
            return
        nodes = tap(reveal(nodes,'review-example'),'review-example')
        clue = control(nodes,'review-clue')['text']
        require(example['prompt'] in clue and example['explain'] not in clue,'Example leaked or failed to open')
        nodes = choose(nodes,example['alternative'])
        clue = control(nodes,'review-clue')['text']
        require(example['retry'] in clue and example['explain'] in clue,'Missing worked example response')
        print('Worked example:',clue,flush=True)
        if written:
            nodes = reveal(nodes,'review-writing')
            require(control(nodes,'review-writing')['text']==draft,'Original draft lost')
            result = submit(nodes,review['reasoning']['answer'],replace=True)
        else:
            require(not heard(nodes,'Check my reason'),'Choice review opened a writing field')
            result = choose(nodes,review['reasoning']['answer'])
        feedback = control(result,'review-feedback')['text']
        require(review['explanation'] in feedback and 'tomorrow' in feedback,'Missing guided review result')
        check_date(result,2)
        save()

        for day,card,gap in [(2,review['alternate'],3),(5,review['extension'],7)]:
            nodes = visit(day)
            require(control(nodes,'review-prompt')['text']==card['prompt'],'Wrong rotation')
            require(not heard(nodes,draft) and not heard(nodes,example['prompt']),'Previous draft or example returned')
            print('Day',day,card['prompt'],flush=True)
            nodes = choose(nodes,card['answer'])
            result = choose(nodes,card['reasoning']['answer'])
            feedback = control(result,'review-feedback')['text']
            require(card['explanation'] in feedback and f'{gap} days' in feedback,'Missing independent review result')
            check_date(result,day+gap)
            save()
        require(shell('cmd','connectivity','airplane-mode')=='enabled' and
                shell('settings','get','global','wifi_on')=='0','Network settings changed')

    def upper_maths_lesson(paths,course,index):
        england = course['path'] == 'england'
        lesson = course['lessons'][index]
        coach = lesson['coach']
        topic = lesson['inquiries'][0]
        nodes = pick(paths,'England · National Curriculum' if england else 'US · California standards')
        for field,label in [('course-stage',course['year']),('course-subject',course['subject']),
                            ('course-picker',course['title'])]:
            nodes = pick(tap(reveal(nodes,field),field),label)

        def press(label, up=False):
            nonlocal nodes
            nodes = tap(reveal(nodes,label,up=up),label)
            print('Selected',label,flush=True)

        def ask(value):
            nonlocal nodes
            nodes = enter(reveal(nodes,'tutor-question'),value)
            nodes = reveal(nodes,'stage-board-label',up=True)

        def method_order():
            nonlocal nodes
            choices = {coach['method']['answer'],coach['method']['alternative']}
            nodes = reveal(nodes,coach['method']['answer'],limit=1700)
            visible = [node.get('text','').strip() for node in nodes if node.get('text','').strip() in choices]
            require(len(visible)==2 and set(visible)==choices,'Missing method choices')
            return visible

        press(f"{index+1}. {lesson['title']}")
        press('course-discuss')
        wrong = next(iter(coach['retry']))
        ask(wrong)
        require(heard(nodes,coach['retry'][wrong]),'Missing supported lesson clue')
        nodes = reveal(nodes,'teacher-review-note')
        notice = control(nodes,'teacher-review-note')['text']
        require('A review of this skill is planned for' in notice,'Missing review notice')
        print(notice,flush=True)
        press('Check my method',up=True)
        original = method_order()
        ask(topic['questions'][0].rstrip('?'))
        require(heard(nodes,topic['first']),'Missing misconception inquiry')
        press('Show me another way')
        press('Show me another way')
        press('Try it with numbers')
        wrong, corrected = ('18.5','17.5 cm') if england else ('5 weeks','3 weeks')
        first, second = topic['practice'][:2]
        ask(wrong)
        require(heard(nodes,first['prompt']), 'The first practice problem disappeared during the retry')
        require(any(heard(nodes,clue) for clue in first['retry'].values()), 'Missing targeted numerical clue')
        require(not heard(nodes,first['worked']), 'The retry revealed its solution')
        ask(corrected)
        require(heard(nodes,first['worked']) and heard(nodes,second['prompt']), 'Missing correction or next practice')
        press('Back to my question')
        require(method_order()==original,'Practice changed the method choice order')
        print('Revised the numerical misconception and restored the original method and choices.',flush=True)
        press('stage-close',up=True)
        save()
        print('Saved the review after offline coaching.',flush=True)

    def upper_maths_reviews(course,index):
        england = course['path'] == 'england'
        review = course['lessons'][index]['review']
        for day,card,gap in [(1,review,3),(4,review['alternate'],7)]:
            if part and part != 'day'+str(day):
                continue
            nodes = visit(day)
            require(control(nodes,'review-prompt')['text']==card['prompt'],'Wrong scheduled review')
            result = choose(choose(nodes,card['answer']),card['reasoning']['answer'])
            feedback = control(result,'review-feedback')['text']
            require(card['explanation'] in feedback and f'{gap} days' in feedback, feedback)
            print('Day',day,card['prompt'],flush=True)
            check_date(result,day+gap)
            save()
        if part in ('day1','day4'):
            return
        if part != 'day12':
            extension_review(review,england)
        if part == 'day11':
            return
        again = visit(12)
        require(control(again,'review-prompt')['text']==review['prompt'], 'The supported review did not rotate once')
        require(not heard(again,review['extension']['reasoning']['alternative']), 'The previous draft reappeared after a restart')
        require(shell('cmd','connectivity','airplane-mode')=='enabled' and
                shell('settings','get','global','wifi_on')=='0','Network settings changed')
        print('Day 12 reopened the next variant without the earlier draft.',flush=True)

    def extension_review(review,england):
        card = review['extension']
        nodes = visit(11)
        require(control(nodes,'review-prompt')['text']==card['prompt'],'Wrong day 11 transfer')
        nodes = tap(reveal(nodes,'review-first'),'review-first')
        wrong = card['alternatives'][0]
        spoken_wrong, spoken_correct = ('twenty five point five centimetres','twenty five centimetres') if england else (
            'eighty five subscribers','sixty subscribers')
        retry = choose(nodes,wrong,spoken_wrong)
        require(heard(retry,card['choiceHints'][wrong]) and not heard(retry,card['explanation']),
                'Missing targeted delayed clue or worked answer leaked')
        nodes = choose(retry,card['answer'],spoken_correct)
        why = card['reasoning']
        nodes = submit(nodes,why['alternative'])
        require(not heard(nodes,card['explanation']), 'The first reasoning draft revealed the worked result')
        nodes = reveal(nodes,'review-writing')
        require(control(nodes,'review-writing')['text']==why['alternative'],'The original reasoning draft was lost')
        result = submit(nodes,why['wording']['answer'][0],replace=True)
        feedback = control(result,'review-feedback')['text']
        require(card['explanation'] in feedback and 'tomorrow' in feedback,feedback)
        print('Day 11:',card['prompt'],flush=True)
        print('Day 11 revised reasoning:',feedback,flush=True)
        check_date(result,12)
        save()

    try:
        shell('settings', 'put', 'global', 'auto_time', '0')
        if start is not None:
            lesson = tap(start, 'welcome-skip')
            panel = tap(lesson, 'Review my learning')
            enabled = tap(reveal(panel, 'review-opt-in'), 'review-opt-in')
            library = tap(reveal(enabled, 'school-courses'), 'school-courses')
            paths = tap(reveal(library, 'course-path'), 'course-path')
        if args.review_upper_maths:
            england = args.review_upper_maths == 'england'
            course_id = 'england-ks4-quadratics' if england else 'us-algebra1-growth'
            path = Path(__file__).resolve().parents[1]/'courses/pathways.json'
            course = next(course for course in json.loads(path.read_text()) if course['id']==course_id)
            index = 2 if england else 1
            if start is not None:
                upper_maths_lesson(paths,course,index)
            if part != 'coach':
                upper_maths_reviews(course,index)
            return
        if args.review_evidence:
            return evidence(paths)
        if args.review_primary or args.review_english or args.review_physics:
            return guided_cycle(paths)
        courses = pick(paths, 'England · National Curriculum')
        stages = tap(reveal(courses, 'course-stage', limit=1650), 'course-stage')
        coins = pick(stages, 'Year 2')
        retry = tap(reveal(coins, '20p and 5p'), '20p and 5p')
        method = tap(reveal(retry, '20p and 10p'), '20p and 10p')
        completed = tap(reveal(method, 'Their values added together'), 'Their values added together')
        require(heard(completed, 'The values tell you'), 'Missing coin feedback')
        save()
        for day, prompt, answer, reason, gap in [
            (1, 'total 45p', '20p', 'Add it to both tens and the five', 3),
            (4, 'badge costs 35p', '10p and 5p', 'The gap from 20p to 35p', 1),
            (5, 'paintbrush', '50p, 5p and 5p', 'Fill the gap from 50p to 60p', 3),
            (8, 'total 45p', None, None, None),
        ]:
            nodes = visit(day)
            question = control(nodes, 'review-prompt')['text']
            require(prompt in question, 'Unexpected review ' + question)
            print('Day', day, question, flush=True)
            if args.review_inquiry or args.review_work:
                nodes = tap(reveal(nodes, 'review-first'), 'review-first')
                step = choose(nodes, answer)
                require(heard(step, 'You chose ' + answer), 'Missing reasoning prompt')
                result = work_through(step) if args.review_work else explore(step)
                feedback = control(result, 'review-feedback')['text']
                require(reason in feedback and 'tomorrow' in feedback, 'Help did not shorten the interval')
                print('Revised draft:', feedback, flush=True)
                check_date(result, 2)
                save()
                fresh = visit(2)
                question = control(fresh, 'review-prompt')['text']
                require('badge costs 35p' in question, 'Missed or double rotation ' + question)
                if args.review_work:
                    require(not heard(fresh,'10+10+5+20') and not heard(fresh,'Before the extra coin'),
                            'Previous calculation visible on restart')
                else:
                    require(not heard(fresh, 'sundial'), 'Previous question visible on restart')
                print('Day 2', question, flush=True)
                break
            if day in (4, 8):
                if day == 4:
                    wrong = 'Two 10p coins'
                    expected = 'Would putting another twenty pence beside the first twenty go past the price?'
                    other = 'After paying thirty pence'
                else:
                    wrong = '50p'
                    expected = 'Would that single coin already be worth more than the target?'
                    other = 'Add that coin to the ones you already have'
                nodes = choose(nodes, wrong)
                clue = control(nodes, 'review-clue')['text']
                require(expected in clue and other not in clue, 'Unexpected retry clue ' + clue)
                require(not heard(nodes, 'The answer is') and not heard(nodes, 'Try again tomorrow.'),
                        'First error revealed the solution')
                print('Guided retry:', clue, flush=True)
            if day == 8:
                missed = choose(nodes, '10p')
                feedback = control(missed, 'review-feedback')['text']
                require('The answer is 20p.' in feedback and 'Two tens and five make 25p.' in feedback
                        and 'Try again tomorrow.' in feedback, 'Missing worked correction ' + feedback)
                print('Second miss:', feedback, flush=True)
                check_date(missed, 9)
                break
            if day == 1:
                nodes = tap(reveal(nodes, 'review-first'), 'review-first')
            step = choose(nodes, answer)
            require(heard(step, 'You chose ' + answer), 'Missing reasoning prompt')
            result = reflect(step) if day == 1 else choose(step, reason)
            feedback = control(result, 'review-feedback')['text']
            require(reason in feedback and ('tomorrow' if gap == 1 else '3 days') in feedback,
                    'Unexpected feedback ' + feedback)
            check_date(result, day + gap)
            save()
    finally:
        shell('cmd', 'alarm', 'set-time', str(int((clock + monotonic() - started) * 1000)))
        shell('settings', 'put', 'global', 'auto_time', automatic)


if args.review_cycle:
    review_cycle()
    raise SystemExit(0)

if args.source_trail:
    nodes = read()
    require(heard(nodes,'Check the source trail'), 'Open the source trail lesson with the teacher first')
    for phrase, target in [
        ('Are these three reports independent', 'arrows end'),
        ('Three different riders', 'Who supplied their times'),
        ('The same student', 'What makes a second report independent'),
    ]:
        nodes = enter(nodes, phrase)
        require(heard(nodes, target), 'Missing reading feedback after ' + phrase)
        print('Reading response passed for ' + phrase, flush=True)
    control(nodes, 'It gathers its own observations')
    retry = tap(nodes, 'It uses a different headline')
    require(heard(retry,'Follow the reporting back'), 'Missing source check clue')
    revised = tap(retry, 'It gathers its own observations')
    require(heard(revised,'Fresh observations can test a story'), 'Missing source check explanation')
    print('Both method choices, retry and revision passed')
    raise SystemExit(0)

if args.notebook_restart:
    start = welcome()
    require(not heard(start,'Continue with a saved notebook'), 'Use a clean installation')

    def create_birch(start):
        lesson = tap(start,'welcome-skip')
        require(heard(lesson,'Talk to Maya'), 'Classroom did not open')
        library = tap(lesson,'My notebook & printing')
        form = tap(library,'new-notebook')
        control(form,'notebook-nickname')
        shell('input','text','Birch')
        sleep(.5)
        if 'mInputShown=true' in shell('dumpsys','input_method'):
            shell('input','keyevent','BACK')
            sleep(.5)
        form = read()
        require(heard(form,'Birch'), 'Nickname entry failed')
        created = tap(form,'Create notebook')
        selected = tap(created,'welcome-skip')
        require(heard(selected,'Birch'), 'Expected synthetic notebook')
        return selected

    def working(nodes):
        courses = tap(reveal(nodes, 'school-courses'), 'school-courses')
        return reveal(courses, 'course-response')

    def menu_from_notes(nodes):
        menu = reveal(nodes, 'My notebook & printing', up=True, limit=1360)
        if not any(node.get('resource-id') == 'save-progress' for node in menu):
            menu = tap(menu, 'My notebook & printing')
        return menu

    def append_note(page, text):
        tap(page, 'course-response')
        sleep(.6)
        require('mInputShown=true' in shell('dumpsys','input_method'), 'No notes keyboard')
        shell('input','keyevent','KEYCODE_MOVE_END')
        shell('input','text',text.replace(' ', '%s'))
        shell('input','keyevent','BACK')
        sleep(.6)
        return read()

    note = 'Birch working'
    filled = append_note(working(create_birch(start)), note)
    require(control(filled, 'course-response')['text'] == note, 'Note entry failed')
    saved = tap(menu_from_notes(filled),'save-progress')
    require(heard(saved,'Saved your place'), 'Notebook save failed')
    print('Saved a synthetic course note in Birch', flush=True)
    # Ensure that the saved notebook was persistent before testing deletion.
    def restart():
        shell('am','force-stop',APP)
        shell('am','start','-W','-n',APP+'/.MainActivity')
        sleep(4)
        return read()

    sleep(3)
    resumed = restart()
    names = tap(resumed,'welcome-notebook')
    require(heard(names,'Birch'), 'Notebook did not survive a cold start')
    chosen = tap(names,'Birch')
    opened = tap(chosen,'welcome-resume')
    resumed_work = working(opened)
    require(control(resumed_work, 'course-response')['text'] == note, 'Saved note did not return')
    print('Recovered the saved note on cold start', flush=True)
    draft = append_note(resumed_work, 'Draft')
    require(control(draft, 'course-response')['text'] == note + 'Draft', 'No unsaved edit')
    menu = menu_from_notes(draft)
    for action in ('Cancel', 'OK'):
        dialog = tap(menu, 'discard-drafts')
        require(heard(dialog, 'Discard unsaved work and teacher conversations in this tab?'),
                'Missing discard confirmation')
        result = tap(dialog, next((n['text'] for n in dialog if n.get('text','').casefold() == action.casefold()), action))
        if action == 'Cancel':
            unchanged = reveal(result, 'course-response')
            require(control(unchanged, 'course-response')['text'] == note + 'Draft',
                    'Cancel lost the unsaved edit')
            menu = menu_from_notes(unchanged)
        else:
            require(heard(result, 'Birch'), 'Discard changed notebook')
            restored = working(result)
            require(control(restored, 'course-response')['text'] == note,
                    'Discard did not restore the saved work')
            menu = menu_from_notes(restored)
        print('Discard dialog passed for ' + action, flush=True)
    require(heard(menu,'Birch'), 'Wrong notebook')
    dialog = tap(menu,'forget-notebook')
    require(heard(dialog,'Forget Birch'), 'Unexpected confirmation')
    x,y = json.loads(control(dialog,'OK')['center'])
    shell('input','tap',str(x),str(y))
    sleep(.8)
    for _ in range(2):
        restarted = restart()
        control(restarted,'welcome-skip')
        require(not heard(restarted,'Continue with a saved notebook'), 'Deleted notebook returned')
        sleep(3)
    print('Notebook absent on two cold starts after interrupted deletion', flush=True)
    replacement = working(create_birch(restarted))
    require(not control(replacement, 'course-response').get('text'), 'Reused nickname inherited a note')
    print('Reused nickname opened with a blank course note')
    raise SystemExit(0)

lesson = tap(welcome(),'welcome-skip')
require(heard(lesson,'Talk to Maya'), 'Classroom did not open')
if args.greeting:
    stage = tap(lesson, 'open-teacher-stage')
    require(heard(stage,'Offline lesson guide'), 'Teacher stage did not open offline')
    pid = shell('pidof', APP)

    for turn in (1,2):
        idle = reveal(stage, 'stage-voice')
        require(heard(idle,'Hear my hello'), 'Missing greeting control')
        wait_audio(pid,False)
        # A layout dump can take several seconds. Sample playback directly
        # and tap the same toggle before the 7.284 s greeting ends.
        x,y = json.loads(control(idle, 'stage-voice')['center'])
        started = monotonic()
        shell('input','tap',str(x),str(y))
        wait_audio(pid,True)
        stop_tap = monotonic() - started
        shell('input','tap',str(x),str(y))
        sleep(.25)
        stage = read()
        reset = monotonic() - started
        require(heard(stage, 'Hear my hello'), 'Greeting button did not reset')
        # The bundled Maya greeting lasts 7.284 s. A late reset could
        # simply mean playback completed while we inspected the layout.
        require(reset < 7, 'Could not distinguish a stop from natural completion')
        wait_audio(pid,False)
        idle_at = monotonic() - started
        require(shell('pidof', APP) == pid, 'Classroom process changed')
        print(f'Maya greeting {turn}: active, stop requested at {stop_tap:.2f}s, '
              f'button reset by {reset:.2f}s, native stream idle by {idle_at:.2f}s',flush=True)
    raise SystemExit(0)

reading = tap(lesson,'Read lesson aloud')
require(heard(reading,'Playing the lesson recording'), 'Bundled voice did not start')
pid = shell('pidof',APP)
require(any('/'+pid+' ' in line and 'state:started' in line for line in shell('dumpsys','audio').splitlines()),
        'Expected active app audio')
print('Offline lesson and Android audio playback passed',flush=True)
stage = tap(reading,'open-teacher-stage')
require(heard(stage,'Offline lesson guide'), 'Expected an offline teacher')
puzzle = tap(stage,'teacher-game')
require(heard(puzzle,'How many taps did you hear altogether?'), 'Missing accessible puzzle text')
if args.drawing:
    puzzle = tap(puzzle,'Mark each tap with Maya')
    require(heard(puzzle,'spaces. Start on the left.'),'Drawing missing')
    puzzle = tap(puzzle,'Next beat')
    require(heard(puzzle,'Beat 1 of 5'),'Missing beat')
    puzzle = tap(puzzle,'Next beat')
    puzzle = tap(puzzle,'Next beat')
    require(heard(puzzle,'tap, tap, rest'),'Rest missing')
    print('Drawing showed the first two taps and a rest',flush=True)
retry = tap(puzzle,'Two')
if args.drawing:
    require(heard(retry,'tap, tap, rest'),'Drawing lost on retry')
    print('Drawing preserved on retry',flush=True)
require(heard(retry,'What happens after the pause?'), 'Missing accessible retry')
if args.drawing:
    success = tap(retry,'Four')
else:
    # Check the actual Android accessibility text and order after each reply.
    def count_options(nodes):
        return [node['text'] for node in nodes if node.get('text') in ('Two', 'Four')]
    order = count_options(retry)
    require(sorted(order)==['Four','Two'], 'Missing counting choices')
    for message in ['A pause separates sounds', 'I clap once']:
        retry = tap(retry, 'puzzle-why')
        require(heard(retry, message) and heard(retry, 'How many taps did you hear altogether?'),
                'Missing explanation or original puzzle')
        require(count_options(retry)==order, 'Changed counting choices')
    success = enter(retry, 'Wait I meant four taps')
    print('Explanation, example, stable choices and typed correction passed', flush=True)
require(heard(success,'Try the next puzzle'), 'Missing follow-up')
second = tap(success,'Try the next puzzle')
require(heard(second,'three times'), 'Missing second puzzle')
print('Accessible puzzle text, retry, correction and follow-up passed')


if args.puzzle_reason:
    if args.puzzle_screens:
        args.puzzle_screens.mkdir(mode=0o700)
    check = enter(second, 'Six because the pause counts as a tap')
    require(heard(check,'long breath') and heard(check,'three times'), 'Missing pause experiment or original goal')
    require(heard(check,'What makes me draw a mark'), 'Missing tally question')
    capture_reply('explanation')
    retry = tap(check,'Every beat, even a rest')
    require(heard(retry,'long breath') and heard(retry,'touch the table'), 'Lost experiment or retry clue')
    capture_reply('retry')
    back = tap(retry,'Hearing a tap')
    require(heard(back,'Count just your marks') and heard(back,'three times'), 'Missing return to the original puzzle')
    capture_reply('return')
    second = tap(back,'Five')
    require(heard(second,'Three and two make five') and heard(second,'Test my idea'), 'Missing worked explanation')
    print('Typed reason, pause experiment, retry, return and worked explanation passed',flush=True)

result = enter(second,'3.5 feet in inches')
require(heard(result,'42 inches'),'Conversion failed')
print('Android conversion passed',flush=True)
exercise = tap(result,'Try a similar calculation')
require(heard(exercise,'5.5 feet in inches'),'Practice failed')
retry = enter(exercise,'66 cm')
require(heard(retry,'Give your answer in inches'),'Unit feedback missing')
print('Android unit check passed',flush=True)
done = enter(retry,'66 inches')
require(heard(done,'66 inches') and heard(done,'Try another'),'Revision failed')
print('Android revised result passed')
