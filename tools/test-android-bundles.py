"""Local tests for unsigned bundle ordering and byte-for-byte comparison."""
from contextlib import nullcontext
from pathlib import Path
import runpy
import subprocess
from unittest.mock import patch
from hashlib import sha256
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile, ZIP_DEFLATED

order = runpy.run_path(str(Path(__file__).with_name('order-android-bundle.py')))['order']
compare = runpy.run_path(str(Path(__file__).with_name('compare-android.py')))['compare']


class Bundles(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.raw, self.other, self.a, self.b = [Path(directory.name)/(s+'.aab') for s in ('raw','other','a','b')]
        self.entries = [('BundleConfig.pb',b'configuration'),('base/manifest/AndroidManifest.xml',b'manifest'),
                        ('base/assets/demo',b'lesson')]

    def write(self, path, entries):
        with ZipFile(path,'w',compression=ZIP_DEFLATED) as z:
            for name, data in entries:
                z.writestr(name,data)

    def test_report_replacement_leaves_readers_a_complete_generation(self):
        publish = runpy.run_path(str(Path(__file__).with_name('check-android.py')))['publish_report']
        report = self.a.with_name('packages.json')
        publish(report, '{"old":true}')
        with report.open() as reader:
            publish(report, '{"new":true}')
            self.assertEqual(reader.read(), '{"old":true}')
        self.assertEqual(report.read_text(), '{"new":true}')
        with self.assertRaises(UnicodeEncodeError):
            publish(report, 'invalid \ud800')
        self.assertEqual(report.read_text(), '{"new":true}')
        self.assertEqual(list(report.parent.iterdir()), [report])

    def test_credits_are_bound_to_each_dependency_and_bundle_report(self):
        check = runpy.run_path(str(Path(__file__).with_name('check-android.py')))['check_credits']
        report = 'BUNDLE-METADATA/com.android.tools.build.libraries/dependencies.pb'
        baseline = {'report_sha256':sha256(b'inputs').hexdigest(),
                    'components':[{'file':name, 'texts':{'META-INF/NOTICE':sha256(b'text').hexdigest()}}
                                  for name in ('a.jar','b.jar')]}
        for bundle in (True,False):
            root = 'base/assets/credits/' if bundle else 'assets/credits/'
            rows = [(root+name+'/META-INF/NOTICE',b'text') for name in ('a.jar','b.jar')]
            if bundle:
                rows.append((report,b'inputs'))
            self.write(self.raw,rows)
            with ZipFile(self.raw) as z:
                self.assertEqual(check(z,bundle,baseline),2)
            bad = [rows[1:],[(rows[0][0],b'changed')]+rows[1:],rows+[(root+'extra',b'text')]]
            if bundle:
                bad.append(rows[:-1]+[(report,b'changed')])
            for entries in bad:
                self.write(self.raw,entries)
                with ZipFile(self.raw) as z, self.assertRaises(ValueError):
                    check(z,bundle,baseline)

    def test_order_changes_only_archive_representation(self):
        self.write(self.raw,self.entries)
        self.write(self.other,reversed(self.entries))
        first = compare(self.raw,self.other)
        self.assertFalse(first['identical'])
        self.assertEqual(first['changed'],[])
        order(self.raw,self.a)
        order(self.other,self.b)
        self.assertTrue(compare(self.a,self.b)['identical'])
        with ZipFile(self.a) as z:
            self.assertEqual({k:z.read(k) for k in z.namelist()},dict(self.entries))

    def test_different_content_stays_different(self):
        self.write(self.raw,self.entries)
        self.write(self.other,self.entries[:-1]+[('base/assets/demo',b'new lesson'),('base/assets/extra',b'more')])
        order(self.raw,self.a)
        order(self.other,self.b)
        result = compare(self.a,self.b)
        self.assertFalse(result['identical'])
        self.assertEqual(result['changed'],['base/assets/demo'])
        self.assertEqual(result['only_rebuild'],['base/assets/extra'])

    def test_installed_code_and_assets(self):
        tools = runpy.run_path(str(Path(__file__).with_name('check-installed-splits.py')))
        verify = tools['verify']
        lib = tools['LIB']
        master = [('classes.dex',b'code'),('assets/credits/lib/NOTICE',b'notice')]
        self.write(self.raw,[('base/dex/classes.dex',b'code'),('base/assets/credits/lib/NOTICE',b'notice'),
                             ('base/'+lib,b'arm64'),('base/lib/armeabi-v7a/unused.so',b'arm32')])
        self.write(self.a,master+[('assets/dexopt/baseline.prof',b'profile')])
        self.write(self.b,[(lib,b'arm64')])
        self.assertEqual(verify(self.raw,[self.a,self.b])['credits'],1)
        with self.assertRaisesRegex(ValueError,'differ'):
            verify(self.raw,[self.a])
        for modified in [[(lib,b'other')],[(lib,b'arm64'),('classes2.dex',b'extra')],
                         [(lib,b'arm64'),('assets/extra',b'extra')]]:
            self.write(self.b,modified)
            with self.assertRaisesRegex(ValueError,'differ'):
                verify(self.raw,[self.a,self.b])
        self.write(self.b,[(lib,b'arm64'),master[0]])
        with self.assertRaisesRegex(ValueError,'Conflicting'):
            verify(self.raw,[self.a,self.b])
        with self.assertRaisesRegex(ValueError,'emulators'):
            tools['inspect']('physical',self.raw)

    def test_only_failed_transfers_are_retried(self):
        pull = runpy.run_path(str(Path(__file__).with_name('check-installed-splits.py')))['pull_split']
        attempts = []
        def transfer(command, source, dest):
            self.assertFalse(Path(dest).exists())
            attempts.append((command,source))
            if len(attempts) == 2:
                Path(dest).write_bytes(b'complete')
                return
            Path(dest).write_bytes(b'truncated')
            raise subprocess.CalledProcessError(1,'adb')

        with patch.dict(pull.__globals__, sleep=lambda delay: None):
            pull(transfer,'base.apk',self.a)
            self.assertEqual(self.a.read_bytes(),b'complete')
            self.assertEqual(attempts,[('pull','base.apk')]*2)
            with self.assertRaisesRegex(RuntimeError,'could not read'):
                pull(transfer,'split.apk',self.b)
            self.assertEqual(len(attempts),5)
            self.assertFalse(self.b.exists())

    def test_installed_package_matches_reviewed_bundle(self):
        tools = runpy.run_path(str(Path(__file__).with_name('check-installed-splits.py')))
        check = tools['package_state']
        app = tools['APP']
        permission = app+'.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION'
        installed = dict(bundle_sha256='bundle',library_sha256='library')
        report = {'app.aab':dict(sha256='bundle',package=app,versionCode='42',permissions=[permission],
                                 embedded={'arm64-v8a':dict(library_sha256='library')})}
        dump = f"""Packages:
  Package [{app}] (abc):
    primaryCpuAbi=arm64-v8a
    versionCode=42 minSdk=24 targetSdk=37
    pkgFlags=[ HAS_CODE ALLOW_CLEAR_USER_DATA ]
    declared permissions:
      {permission}: prot=signature
    requested permissions:
      {permission}
    install permissions:
      {permission}: granted=true
    User 0: private
"""
        self.assertEqual(check(dump,report,installed)['versionCode'],'42')
        for old,new in [('42 minSdk','43 minSdk'),('arm64-v8a','x86_64'),('prot=signature','prot=normal'),
                        ('HAS_CODE','HAS_CODE DEBUGGABLE'),('HAS_CODE','HAS_CODE ALLOW_BACKUP'),
                        ('granted=true','granted=false'),('requested permissions:', 'requested permissions:\n      android.permission.INTERNET'),
                        ('declared permissions:', 'missing:')]:
            with self.subTest(change=new), self.assertRaises(ValueError):
                check(dump.replace(old,new),report,installed)
        for key in installed:
            with self.assertRaises(ValueError):
                check(dump,report,{**installed,key:'stale'})
        with self.assertRaises(ValueError):
            check(dump+dump,report,installed)

    def test_freeze_external_reference_checks_actual_files(self):
        module = runpy.run_path(str(Path(__file__).with_name("assemble-rehearsal.py")))
        freeze = module["freeze"]
        root = self.a.parent
        source = root/"reference"
        page = b"classroom"
        for name, member in module["BROWSER"].items():
            self.write(root/name, [(member, page)])

        def archived(revision, name):
            self.assertEqual(revision, "test")
            if name.startswith("examples/"):
                return (root/Path(name).name).read_bytes()
            return page if name == "index.html" else name.encode()

        freeze.__globals__["archived"] = archived
        freeze.__globals__["browser_recipe"] = lambda revision: nullcontext(None)
        packages, comparison = {}, {}
        for name in module["ANDROID"]:
            payload = name.encode()
            path = source/name
            path.parent.mkdir(parents=True)
            path.write_bytes(payload)
            digest = sha256(payload).hexdigest()
            comparison[name] = dict(reference=digest, rebuild=digest, identical=True)
            packages[(module["OUTPUTS"]/name).as_posix()] = dict(sha256=digest, embedded={
                abi:dict(html_sha256=sha256(page).hexdigest()) for abi in ("arm64-v8a","armeabi-v7a")})

        dest = root/"result"
        dest.mkdir()
        freeze(dest, "test", packages, comparison, source)
        for name in module["ANDROID"]:
            self.assertEqual((dest/Path(name).name).read_bytes(), name.encode())
        path.write_bytes(b"replaced after comparison")
        with self.assertRaisesRegex(ValueError, "Stale or mismatched"):
            freeze(dest, "test", packages, comparison, source)

    def test_refuse_signed_input_and_in_place_changes(self):
        self.write(self.raw,self.entries+[('META-INF/TEST.RSA',b'test')])
        with self.assertRaises(ValueError):
            order(self.raw,self.a)
        self.assertFalse(self.a.exists())
        self.write(self.raw,self.entries)
        with self.assertRaises(ValueError):
            order(self.raw,self.raw)


if __name__ == '__main__':
    unittest.main()
