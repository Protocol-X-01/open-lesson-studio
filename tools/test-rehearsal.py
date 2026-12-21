"""Reject stale rehearsal files without generating a real Android build."""
from importlib import import_module
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

release = import_module('assemble-rehearsal')


class Rehearsal(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.source = root/'source'
        self.source.mkdir()
        subprocess.run(['git','init','-q',self.source],check=True)
        local = patch.object(release,'ROOT',self.source)
        local.start()
        self.addCleanup(local.stop)
        self.android_outputs = root/release.OUTPUTS
        self.output = root/'result'
        self.output.mkdir()
        self.browser = b'page'
        self.packages = {}
        self.comparison = {}
        for name in release.ANDROID:
            path = release.OUTPUTS/name
            artifact = root/path
            artifact.parent.mkdir(parents=True)
            artifact.write_bytes(name.encode())
            sha = release.digest(artifact)
            self.comparison[name] = dict(reference=sha,rebuild=sha,identical=True)
            self.packages[path.as_posix()] = dict(sha256=sha,embedded={
                abi:dict(html_sha256=release.hashlib.sha256(b'page').hexdigest())
                for abi in ('arm64-v8a','armeabi-v7a')})

    def freeze(self):
        (self.source/'examples').mkdir()
        for name, html in release.BROWSER.items():
            with ZipFile(self.source/'examples'/name,'w') as archive:
                archive.writestr(html,self.browser)
        for name in ('index.html','LICENSE','NOTICE','MEDIA-NOTICES.txt'):
            (self.source/name).write_bytes(b'page')
        subprocess.run(['git','add','.'],cwd=self.source,check=True)
        revision = subprocess.check_output(['git','write-tree'],cwd=self.source,text=True).strip()
        release.freeze(self.output,revision,self.packages,self.comparison,outputs=self.android_outputs)

    def test_success(self):
        self.freeze()
        entries = (self.output/'SHA256SUMS').read_text().splitlines()
        self.assertEqual(len(entries),10)
        for row in entries:
            checksum, name = row.split('  ')
            self.assertEqual(checksum,release.digest(self.output/name))

    def test_stale_browser(self):
        self.browser = b'old page'
        with self.assertRaisesRegex(ValueError,'does not contain'):
            self.freeze()

    def test_mixed_android_builds(self):
        self.comparison[release.ANDROID[1]]['rebuild'] = 'different'
        with self.assertRaisesRegex(ValueError,'mismatched'):
            self.freeze()

    def test_stale_native_html(self):
        next(iter(self.packages.values()))['embedded']['armeabi-v7a']['html_sha256'] = 'old page'
        with self.assertRaisesRegex(ValueError,'Wrong embedded'):
            self.freeze()


if __name__ == '__main__':
    unittest.main()
