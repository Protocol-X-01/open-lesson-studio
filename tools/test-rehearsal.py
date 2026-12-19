"""Reject stale rehearsal files without generating a real Android build."""
from importlib import import_module
import io
from pathlib import Path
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

        def archived(revision, name):
            if not name.endswith('.zip'):
                return b'page'
            out = io.BytesIO()
            with ZipFile(out,'w') as archive:
                archive.writestr(release.BROWSER[Path(name).name], self.browser)
            return out.getvalue()

        local = patch.object(release, 'archived', archived)
        local.start()
        self.addCleanup(local.stop)

    def freeze(self):
        release.freeze(self.output,'abc123',self.packages,self.comparison, outputs=self.android_outputs)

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
