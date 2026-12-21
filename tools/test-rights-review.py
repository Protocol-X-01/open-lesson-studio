"""Offline regression tests for inventory boundaries and review evidence."""
from importlib import import_module
import io
import json
import csv
from pathlib import Path
import subprocess
import re
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch
from zipfile import ZipFile
from review_fingerprint import IDENTITY_COLUMNS, REVIEW_COLUMNS

review = import_module('prepare-rights-review')
native = review.native


class Review(unittest.TestCase):
    def test_audio_links_preserve_each_use_and_reject_stale_sources(self):
        links = import_module('prepare-audio-rights-links').link_audio
        clip = native.digest(b'audio')
        text = native.digest(b'words')
        source = ('reading','books.json#example/en')
        card = ('card','first-card-audio.js#es/example')
        narration = ('tracks','assets/lesson-voices/example.mp3')
        items = {narration:('Robin',clip),card:('example',clip),
                 source:('Story',text),('classroom source','flashcards.js'):('cards',text)}
        track = (*narration,clip,'part-0','Robin','en-GB',text,*source)
        audio, writing, shared = links(items,[list(track)])
        self.assertEqual(len(audio),2)
        self.assertEqual({row[:2] for row in writing}, {source,('classroom source','flashcards.js')})
        self.assertEqual({row[2:4] for row in shared},{narration,card})
        self.assertTrue(all(row[0:2] == (clip,2) for row in shared))
        with self.assertRaisesRegex(ValueError,'no written-source link'):
            links(items,[])
        with self.assertRaisesRegex(ValueError,'Audio link differs'):
            links(items,[track,track])
        with self.assertRaisesRegex(ValueError,'Audio link differs'):
            links(items,[(*narration,text,*track[3:])])
        with self.assertRaisesRegex(ValueError,'Written source is missing'):
            links(items,[(*track[:-1],'books.json#other/en')])

    def test_full_item_coverage(self):
        items = list(review.classroom_items())
        counts = review.Counter(x[0] for x in items)
        measurement_tracks = set()
        approach_tracks = set()
        for source in (review.ROOT/'courses').glob('*.json'):
            for course in json.loads(source.read_bytes()):
                for step,lesson in enumerate(course['lessons']):
                    for state,_ in enumerate(lesson.get('measurementModel',{}).get('observations',[])):
                        measurement_tracks.add(f'assets/lesson-voices/c__{course["id"]}__{step}__measure_{state}.mp3')
                    for index,inquiry in enumerate(lesson.get('inquiries',[])):
                        for teacher in inquiry.get('approaches',{}):
                            approach_tracks.add(
                                f'assets/lesson-voices/c__{course["id"]}__{step}__approach_{index}_{teacher.lower()}.mp3')
        tracks = {name for group,name,_,_ in items if group=='tracks'}
        self.assertEqual({name for name in tracks if '__measure_' in name},measurement_tracks)
        self.assertEqual({name for name in tracks if '__approach_' in name},approach_tracks)
        guided_tracks = {name for name in tracks if '/u__' in name}
        british_guided = {name for name in guided_tracks if name.endswith('__en-gb.mp3')}
        self.assertEqual(len(british_guided),counts['guided'])
        self.assertEqual({name.replace('__en-gb.mp3','.mp3') for name in british_guided},guided_tracks-british_guided)
        science = json.loads(subprocess.check_output(['node','-p',
            "JSON.stringify(require('./science.js').approachRecordings().map(item=>item.key))"],cwd=review.ROOT))
        science_tracks = {f'assets/lesson-voices/{key}__{locale}.mp3'
                          for key in science for locale in ('en-gb','en-us')}
        self.assertEqual({name for name in tracks if '/science__' in name},science_tracks)
        books = json.loads((review.ROOT/'books.json').read_bytes())
        teachers = json.loads((review.ROOT/'teacher-introductions.json').read_bytes())
        story_tracks = {
            f'assets/lesson-voices/story__{book["id"]}__{section}__{teacher.lower()}__{locale}.mp3'
            for book in books
            for section in ['title','question',*(f'part-{i}' for i,_ in
                enumerate(re.split(r'\n\s*\n',book['editions']['en']['body'])))]
            for teacher in teachers
            for locale in ('en-gb','en-us')}
        self.assertEqual({name for name in tracks if '/story__' in name},story_tracks)
        self.assertEqual(counts['tracks'],counts['course']+len(guided_tracks)+len(measurement_tracks)+
                         len(approach_tracks)+len(science_tracks)+len(story_tracks))
        self.assertEqual(counts['reading'],54)
        self.assertEqual(counts['teacher introduction'],8)
        sources = {name for group,name,_,_ in items if group=='classroom source'}
        self.assertTrue({'science.js','tutor-client.js','lesson-dialogue.js','teacher-stage-art.js',
                         'template.html','worksheet.js'} <= sources)
        intros = json.loads((review.ROOT/'teacher-introductions.json').read_bytes())
        for teacher,intro in intros.items():
            self.assertIn(('teacher introduction','teacher-introductions.json#'+teacher,
                           teacher,native.digest(review.encoded(intro))),items)
        self.assertEqual(counts['card'],703)
        card_names = {name for group,name,_,_ in items if group=='card'}
        self.assertEqual({name.removeprefix('first-card-audio.js#en/') for name in card_names if '#en/' in name},
                         {name.removeprefix('first-card-audio.js#en-US/') for name in card_names if '#en-US/' in name})
        self.assertEqual(counts['launcher'],15)
        self.assertEqual(counts['store'],13)
        self.assertEqual(list(review.classroom_items(include_android=False)),
                         [row for row in items if row[0] not in {'launcher','store'}])
        self.assertEqual(len(items),len({(g,n) for g,n,_,_ in items}))
        for group,name,_,key in items:
            self.assertRegex(key,r'^[0-9a-f]{64}$')
            if group in ('tracks','embedded','art','classroom source'):
                self.assertEqual(key,native.digest((review.ROOT/name).read_bytes()))

    def test_download_evidence(self):
        page = b'classroom'
        runtime = {'NOTICE':b'credit','LICENSE':b'terms','MEDIA-NOTICES.txt':b'media',
                   'Start classroom.cmd':b'launcher','serve.mjs':b'server','a.mp3':b'audio'}
        tracks = [('tracks','a.mp3','teacher',native.digest(b'audio'))]
        freeze = review.rehearsal
        with TemporaryDirectory() as temp, patch.object(review.spoken,'runtime_files',return_value=runtime):
            folder = Path(temp)
            (folder/'REHEARSAL.txt').write_text('Source revision '+'a'*40)
            packages = {}
            for name in freeze.ANDROID:
                (folder/Path(name).name).write_bytes(b'android')
                packages[(freeze.OUTPUTS/name).as_posix()] = dict(sha256=native.digest(b'android'),
                    embedded={abi:dict(html_sha256=native.digest(page)) for abi in native.TARGETS})
            common = {k:runtime[k] for k in ('LICENSE','NOTICE','MEDIA-NOTICES.txt','a.mp3')}
            for name,data in common.items():
                (folder/name).write_bytes(data)
            archives = {'index.html':page}
            for name,html in freeze.BROWSER.items():
                files = runtime if html == 'index.html' else common
                review.spoken.write_archive(folder/name, {html:page,**files})
                archives['examples/'+name] = (folder/name).read_bytes()
            def verify(items):
                with (patch.object(freeze,'archived',side_effect=lambda revision,name: archives[name]),
                      patch.object(freeze.subprocess,'check_output',return_value=
                                   'examples/Open-Lesson-Studio-offline.zip\nexamples/Spoken-Classroom.zip\n')):
                    return review.distribution(folder,packages,page,items)
            rows = tracks.copy()
            self.assertEqual(len(verify(rows)['sha256']),4)
            self.assertEqual(len(rows),len(runtime))
            self.assertIn(('spoken download','Start classroom.cmd','tools/spoken_package.py (Windows)',
                           native.digest(b'launcher')),rows)
            with self.assertRaisesRegex(ValueError,'Recording inventory'):
                verify([])
            spoken = folder/'Spoken-Classroom.zip'
            for change in [{'serve.mjs':b'changed'}, {'index.html':b'old'}, {'extra':b''}]:
                review.spoken.write_archive(spoken,{'index.html':page,**runtime,**change})
                with self.assertRaisesRegex(ValueError,'Outdated|Unexpected'):
                    verify(tracks.copy())
            spoken.write_bytes(archives['examples/'+spoken.name])
            archives['examples/'+spoken.name] = b'other revision'
            with self.assertRaisesRegex(ValueError,'source revision'):
                verify(tracks.copy())
            (folder/'NOTICE').write_bytes(b'stale')
            with self.assertRaisesRegex(ValueError,'Different notice'):
                verify(tracks.copy())
            (folder/Path(freeze.ANDROID[-1]).name).write_bytes(b'stale')
            with self.assertRaisesRegex(ValueError,'Different Android'):
                verify(tracks.copy())

    def test_browser_delta_checks_the_baseline_and_excludes_native_rows(self):
        delta = import_module('compare-browser-rights')
        old, new = native.digest(b'old'), native.digest(b'new')
        with TemporaryDirectory() as temp:
            folder = Path(temp)
            for name in review.rehearsal.BROWSER:
                (folder/name).write_bytes(b'older download')
            baseline = {'revision':'a'*40,'sha256':{
                name:native.digest(b'older download') for name in review.rehearsal.BROWSER}}
            pinned = folder/'pinned.json'
            pinned.write_text(json.dumps({'distribution': baseline}))
            (folder/'summary.json').write_text(pinned.read_text())
            previous = {('classroom source','algebra.js'):('Algebra',old),
                        ('Rust crate','native'):('Native',old)}
            with (patch.object(delta,'read_inventory',return_value=({'inventory_sha256':old},previous,set())),
                  patch.object(delta.subprocess,'check_output',return_value='b'*40),
                  patch.object(delta.subprocess,'run',return_value=Mock(returncode=0)),
                  patch.object(review,'verified_page',return_value=b'classroom'),
                  patch.object(review,'classroom_items',return_value=[('classroom source','algebra.js','Algebra',new)]),
                  patch.object(review.rehearsal,'build_browser_downloads') as build,
                  patch.object(review,'browser_distribution',return_value={}) as verify):
                result = delta.browser_delta(folder,pinned,folder)
                self.assertEqual(result['totals'],{'changed':1})
                self.assertEqual(result['changes'],[{'group':'classroom source','source':'algebra.js','status':'changed'}])
                self.assertNotIn('Rust crate',result['groups'])
                build.assert_called_once()
                build.reset_mock()
                current = folder/'retained'
                verify.return_value = {'Spoken-Classroom.zip':new}
                result = delta.browser_delta(folder,pinned,folder,current_downloads=current)
                self.assertEqual(result['current']['sha256'],verify.return_value)
                verify.assert_called_with(current,'b'*40,b'classroom',
                                          [('classroom source','algebra.js','Algebra',new)])
                build.assert_not_called()
                (folder/'Spoken-Classroom.zip').write_bytes(b'altered download')
                with self.assertRaisesRegex(ValueError,'Baseline browser download differs'):
                    delta.browser_delta(folder,pinned,folder)

    def test_generated_downloads_use_committed_inputs_and_verify_each_edition(self):
        freeze = review.rehearsal
        with TemporaryDirectory() as temp:
            folder = Path(temp)
            source = folder/'source'
            source.mkdir()
            output = folder/'downloads'
            for name in (*review.spoken.RUNTIME,'docs/spoken-quickstart.txt','index.html'):
                file = source/name
                file.parent.mkdir(parents=True,exist_ok=True)
                file.write_text(name)
            (source/'tools/spoken_package.py').write_bytes(Path(review.spoken.__file__).read_bytes())
            subprocess.run(['git','init','-q'],cwd=source,check=True)
            subprocess.run(['git','add','.'],cwd=source,check=True)
            subprocess.run(['git','-c','user.name=Test','-c','user.email=test@example.com',
                            'commit','-qm','Browser recipe'],cwd=source,check=True)
            revision = subprocess.check_output(['git','rev-parse','HEAD'],cwd=source,text=True).strip()
            (source/'index.html').write_text('dirty, unrelated page')
            with patch.object(freeze,'ROOT',source):
                freeze.build_browser_downloads(revision,output)
                self.assertEqual(freeze.check_browser_downloads(revision,output),
                                 {name:True for name in freeze.BROWSER})
                offline = output/'Open-Lesson-Studio-offline.zip'
                with ZipFile(offline) as archive:
                    self.assertEqual(archive.read('Open-Lesson-Studio.html'),b'index.html')
                with ZipFile(offline,'a') as archive:
                    archive.writestr('unexpected.txt','extra')
                self.assertEqual(freeze.check_browser_downloads(revision,output),
                                 {'Open-Lesson-Studio-offline.zip':False,'Spoken-Classroom.zip':True})

    def test_csv_literals(self):
        for label in ('=x','-7','  @x','+SUM()'):
            self.assertEqual(review.cell(label),"'"+label)

    def test_component_evidence_distinguishes_named_credits_from_identical_bytes(self):
        evidence = import_module('prepare-component-evidence')
        shared, missing, direct, parent = ('a'*64, 'b'*64, 'c'*64, 'd'*64)
        named = evidence.CREDITS+'one.jar/META-INF/LICENSE'
        ambiguous = evidence.CREDITS+'same.jar/META-INF/LICENSE'

        def maven(name, archive):
            return dict(coordinate=name, file=archive, sha256='e'*64, pom_sha256=direct, declarations=[],
                        parent=dict(pom_sha256=parent,declarations=[{'name':'Apache-2.0'}]),
                        texts={'META-INF/LICENSE':shared})

        report = dict(android=dict(components=[
            maven('group:one:1','one.jar'),maven('group:two:1','same.jar'),maven('other:two:1','same.jar')]),
            rust=dict(components=[dict(crate='example',version='1',sha256='f'*64,declared='MIT',
                targets=['arm64-v8a'],texts={'LICENSE':shared,'NOTICE':missing})]),
            packaged_texts={named:shared,ambiguous:shared})
        components,mappings,texts,summary = evidence.build_index(report)
        self.assertEqual(summary['distinct_source_notice_digests'],2)
        self.assertEqual(summary['shared_source_notice_digests'],1)
        self.assertEqual(summary['notice_matches'], {
            'Same archive name and source entry':1,
            'Same bytes at other bundle paths':3,
            'No exact match in indexed bundle texts':1,
        })
        self.assertEqual(components[0][6:8],(direct,parent))
        self.assertEqual(mappings[0][5],named)
        self.assertEqual(mappings[1][5],'')
        self.assertEqual(mappings[2][5],'')
        self.assertEqual(mappings[3][5],'')
        self.assertEqual(dict((digest,count) for digest,count,_ in texts),
                         {shared:4,missing:1,direct:3,parent:3})

    def test_component_packet_uses_bound_bundle_entries_and_keeps_reviewer_fields_private(self):
        evidence = import_module('prepare-component-evidence')
        decisions = import_module('check-rights-decisions')
        with TemporaryDirectory() as temp:
            root = Path(temp)
            folder = root/'inventory'
            texts = folder/'source-texts'
            texts.mkdir(parents=True)
            data = b'Licence for a fixture'
            text = native.digest(data)
            (texts/text).write_bytes(data)
            packaged = evidence.CREDITS+'example.jar/META-INF/LICENSE'
            bundle = root/decisions.ARTIFACTS[0]
            with ZipFile(bundle,'w') as archive:
                archive.writestr(packaged,data)
            for name in decisions.ARTIFACTS[1:]:
                (root/name).write_bytes(name.encode())
            hashes = {name:native.digest((root/name).read_bytes()) for name in decisions.ARTIFACTS}
            distribution = dict(revision='a'*40,sha256=hashes)
            report = dict(bundle_sha256=hashes[bundle.name],distribution=distribution,
                          packaged_texts={packaged:text},android={'components':[]},rust={'components':[]})
            row = ('art','asset','title',text)
            pinned = root/'retained.json'

            def save_report():
                (folder/'components.json').write_text(json.dumps(report))
                summary = dict(bundle_sha256=hashes[bundle.name],html_sha256=text,distribution=distribution,
                               rows={'art':1},total=1,source_files=1,
                               inventory_sha256=review.inventory_digest(text,report,[row],[text]))
                for target in (pinned,folder/'summary.json'):
                    target.write_text(json.dumps(summary))

            save_report()
            with (folder/'review.csv').open('w',newline='') as stream:
                writer = csv.writer(stream)
                writer.writerow(IDENTITY_COLUMNS+REVIEW_COLUMNS)
                writer.writerow((*row,'In review','private creator','private origin','','','','private reviewer',''))
            packet = root/'packet'
            result = evidence.prepare(folder,pinned,root,packet)
            self.assertEqual(result['pending_rows'],1)
            self.assertEqual((packet/'source-texts'/text).read_bytes(),data)
            self.assertNotIn('private', ''.join(p.read_text() for p in packet.glob('*.csv')))
            with self.assertRaisesRegex(ValueError,'new evidence directory'):
                evidence.prepare(folder,pinned,root,packet)
            report['packaged_texts'] = {packaged:'b'*64}
            save_report()
            with self.assertRaisesRegex(ValueError,'Bundle text differs'):
                evidence.prepare(folder,pinned,root,root/'no-packet')
            self.assertFalse((root/'no-packet').exists())

    def test_nested_text_collection(self):
        jar = io.BytesIO()
        with ZipFile(jar,'w') as out:
            out.writestr('META-INF/NOTICE',b'credit')
            out.writestr('example/LicenseInfo.class',b'bytecode')
        aar = io.BytesIO()
        with ZipFile(aar,'w') as out:
            out.writestr('classes.jar',jar.getvalue())
            out.writestr('LICENSE-MIT',b'credit')
        files = {}
        with ZipFile(aar) as archive:
            found = native.notices(archive,files)
        self.assertEqual(set(found),{'classes.jar!/META-INF/NOTICE','LICENSE-MIT'})
        self.assertEqual(files,{native.digest(b'credit'):b'credit'})

    def test_archive_identity(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp)/'wrong.aab'
            with ZipFile(path,'w') as out:
                out.writestr('base/lib/arm64-v8a/libopen_lesson_studio_lib.so',b'wrong')
            (Path(tmp)/'Cargo.lock').write_text('package = []')
            release = Path(tmp)/'target/aarch64-linux-android/release'
            release.mkdir(parents=True)
            (release/'libopen_lesson_studio_lib.so').write_bytes(b'other')
            with patch.object(native,'APP',Path(tmp)), ZipFile(path) as archive:
                with self.assertRaisesRegex(ValueError,'Native output mismatch'):
                    native.rust_inputs(archive,Path(tmp),{})

    def test_inventory_reads_the_configured_cargo_target(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/'Cargo.lock').write_text('package = []')
            target_dir = root/'scratch'
            archive = io.BytesIO()
            with ZipFile(archive,'w') as bundle:
                for abi,target in native.TARGETS.items():
                    release = target_dir/target/'release'
                    release.mkdir(parents=True)
                    (release/'libopen_lesson_studio_lib.so').write_bytes(abi.encode())
                    bundle.writestr(f'base/lib/{abi}/libopen_lesson_studio_lib.so',abi.encode())
            with (patch.object(native,'APP',root),
                  patch.dict(native.os.environ,{'CARGO_TARGET_DIR':str(target_dir)}),
                  patch.object(native.subprocess,'check_output',return_value='open-lesson-studio v1.0.0|Apache-2.0'),
                  ZipFile(archive) as bundle):
                report = native.rust_inputs(bundle,root,{})
            self.assertEqual(report['native'],{abi:native.digest(abi.encode()) for abi in native.TARGETS})

    def test_comparison_keeps_review_decisions_private(self):
        compare = import_module('compare-rights-review').compare
        with TemporaryDirectory() as tmp:
            old,new = [Path(tmp)/name for name in ('old','new')]
            key = native.digest(b'text')
            for folder in (old,new):
                (folder/'source-texts').mkdir(parents=True)
                (folder/'source-texts'/key).write_bytes(b'text')
                (folder/'summary.json').write_text(json.dumps(dict(bundle_sha256=key,html_sha256=key,
                    total=4,rows={'course':4},source_files=1)))
                (folder/'components.json').write_text(json.dumps(dict(bundle_sha256=key)))
                with (folder/'review.csv').open('w',newline='') as out:
                    writer = csv.writer(out)
                    writer.writerow(['Group','Source or component','Title, voice or declared licence','SHA-256','Reviewer'])
                    writer.writerow(['course','a','private',key,'reviewer '+folder.name])
                    writer.writerow(['course','b',folder.name,key,''])
                    writer.writerow(['course','c','private',native.digest(folder.name.encode()),''])
                    writer.writerow(['course',folder.name,'private',key,''])
            result = compare(old,new)
            self.assertEqual(result['groups']['course'],dict(added=1,removed=1,same=1,changed=2))
            self.assertNotIn('private',json.dumps(result))
            self.assertNotIn('reviewer',json.dumps(result))
            (new/'source-texts'/key).write_bytes(b'edited')
            with self.assertRaisesRegex(ValueError,'Source text'):
                compare(old,new)
            (new/'source-texts'/key).write_bytes(b'text')
            with (new/'review.csv').open('a') as out:
                csv.writer(out).writerow(['course','a','duplicate',key,''])
            with self.assertRaisesRegex(ValueError,'Duplicate'):
                compare(old,new)

    def test_decision_check_requires_evidence_for_the_exact_frozen_artifacts(self):
        decisions = import_module('check-rights-decisions')
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root/'review'
            folder.mkdir()
            (folder/'source-texts').mkdir()
            hashes = {}
            for name in decisions.ARTIFACTS:
                (root/name).write_bytes(name.encode())
                hashes[name] = native.digest(name.encode())
            key = hashes['classroom-unsigned.aab']
            distribution = dict(revision='a'*40, sha256=hashes)
            components = dict(bundle_sha256=key, distribution=distribution)
            (folder/'components.json').write_text(json.dumps(components))
            rows = [['art','private-source','private-title',key],['course','other','example',key]]
            summary = dict(bundle_sha256=key, html_sha256=key, total=2, rows={'art':1,'course':1},
                           source_files=0, inventory_sha256=review.inventory_digest(key,components,rows,[]),
                           distribution=distribution)
            pinned = root/'pinned.json'
            for path in (folder/'summary.json', pinned):
                path.write_text(json.dumps(summary))
            approved = ['Approved','private-creator','private-origin','private-evidence','private-use',
                        'private-credit','private-reviewer','2026-12-16']
            def save(art, course=approved):
                with (folder/'review.csv').open('w',newline='') as out:
                    writer = csv.writer(out)
                    writer.writerow(IDENTITY_COLUMNS + REVIEW_COLUMNS)
                    writer.writerow(rows[1]+course)
                    writer.writerow(rows[0]+art)

            save(['Unreviewed']+['']*7)
            self.assertEqual(decisions.audit(folder,pinned,root)['pending_rows'],1)
            save(approved[:-1]+['2026-02-30'])
            incomplete = decisions.audit(folder,pinned,root)
            self.assertEqual(incomplete['missing_or_invalid_approval_fields'],{'Date':1})
            self.assertNotIn('private-',json.dumps(incomplete))
            save(approved, ['Blocked']+['']*7)
            self.assertFalse(decisions.audit(folder,pinned,root)['all_decisions_recorded'])
            save(approved)
            self.assertTrue(decisions.audit(folder,pinned,root)['all_decisions_recorded'])
            with self.assertRaisesRegex(ValueError,'separately retained'):
                decisions.audit(folder,folder/'summary.json',root)
            (root/'Spoken-Classroom.zip').write_bytes(b'changed')
            with self.assertRaisesRegex(ValueError,'Frozen file differs'):
                decisions.audit(folder,pinned,root)

    def test_browser_review_requires_two_pinned_downloads_and_keeps_approvals_private(self):
        decisions = import_module('check-rights-decisions')
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            key = native.digest(b'original')
            row = ('course','course.json#0','Example lesson',key)
            for name in decisions.BROWSER_ARTIFACTS:
                (root/name).write_bytes(b'original')
            review_folder = root/'review'
            with (patch.object(review.subprocess,'check_output',return_value='a'*40),
                  patch.object(review.subprocess,'run',return_value=Mock(returncode=0)),
                  patch.object(review,'verified_page',return_value=b'original'),
                  patch.object(review.rehearsal,'archived',return_value=b'original'),
                  patch.object(review,'classroom_items',return_value=[row]) as items,
                  patch.object(review,'browser_distribution',return_value=dict.fromkeys(decisions.BROWSER_ARTIFACTS,key))):
                summary = review.prepare_browser(root,review_folder)
                items.assert_called_once_with(include_android=False)
            self.assertIsNone(summary['bundle_sha256'])
            self.assertEqual(summary['distribution']['scope'],'browser')
            pin = root/'pin.json'
            pin.write_text(json.dumps(summary))
            pending = decisions.audit(review_folder,pin,root,browser=True)
            self.assertFalse(pending['all_decisions_recorded'])
            self.assertEqual(pending['pending_rows'],1)
            with self.assertRaisesRegex(ValueError,'selected distribution scope'):
                decisions.audit(review_folder,pin,root)
            approved = ['Approved',*['private notes']*6,'2026-12-21']
            with (review_folder/'review.csv').open('w',newline='') as stream:
                writer = csv.writer(stream)
                writer.writerow(IDENTITY_COLUMNS + REVIEW_COLUMNS)
                writer.writerow([*row,*approved])
            result = decisions.audit(review_folder,pin,root,browser=True)
            self.assertTrue(result['all_decisions_recorded'])
            self.assertNotIn('private notes',json.dumps(result))
            (root/'Open-Lesson-Studio-offline.zip').write_bytes(b'new')
            with self.assertRaisesRegex(ValueError,'Frozen file differs'):
                decisions.audit(review_folder,pin,root,browser=True)

    def test_inventory_digest_separates_source_identity_from_review_notes(self):
        read = import_module('compare-rights-review').read_inventory
        with TemporaryDirectory() as tmp:
            folder = Path(tmp)
            (folder/'source-texts').mkdir()
            key = native.digest(b'example')
            components = dict(bundle_sha256=key,metadata='original')
            (folder/'components.json').write_text(json.dumps(components))
            rows = [['course','a','Shadow',key],['course','b','Boat',key]]
            checksum = review.inventory_digest(key,components,rows,[])
            summary = dict(bundle_sha256=key,html_sha256=key,total=2,rows={'course':2},
                           source_files=0,inventory_sha256=checksum)
            (folder/'summary.json').write_text(json.dumps(summary))
            def save(data):
                with (folder/'review.csv').open('w',newline='') as out:
                    writer = csv.writer(out)
                    writer.writerow(['Group','Source or component','Title, voice or declared licence','SHA-256','Reviewer'])
                    for row in data:
                        writer.writerow(row+['private comment'])
            save(reversed(rows))
            pinned = folder/'reference.json'
            pinned.write_text(json.dumps(summary))
            self.assertEqual(read(folder,pinned)[0]['inventory_sha256'],checksum)
            pinned.write_text(json.dumps(dict(summary,distribution={'revision':'stale'})))
            with self.assertRaisesRegex(ValueError,'expected summary'):
                read(folder,pinned)
            pinned.write_text(json.dumps(summary))
            legacy = summary.copy()
            del legacy['inventory_sha256']
            (folder/'summary.json').write_text(json.dumps(legacy))
            self.assertIsNone(read(folder)[0]['inventory_sha256'])
            with self.assertRaisesRegex(ValueError,'expected summary'):
                read(folder,pinned)
            (folder/'summary.json').write_text(json.dumps(summary))
            for i,change in [(1,'moved'),(2,'Edited'),(3,native.digest(b'changed'))]:
                edited = rows[0].copy()
                edited[i] = change
                save([edited,rows[1]])
                with self.assertRaisesRegex(ValueError,'prepared evidence'):
                    read(folder)
            save(rows)
            components['metadata'] = 'changed'
            (folder/'components.json').write_text(json.dumps(components))
            with self.assertRaisesRegex(ValueError,'prepared evidence'):
                read(folder)

    def test_cache_component_restrictions(self):
        for value in ('','..','/tmp','../test','x/*','file:name'):
            with self.assertRaises(ValueError):
                native.component(value)


if __name__=='__main__':
    unittest.main()
