"""Freeze one local, unsigned build and its evidence outside the replaceable build directory."""
import argparse
from contextlib import contextmanager
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUTPUTS = Path('app/src-tauri/gen/android/app/build/outputs')
ANDROID = ['rehearsal/classroom-unsigned.aab', 'apk/universal/release/app-universal-release-unsigned.apk']
BROWSER = {'Open-Lesson-Studio-offline.zip':'Open-Lesson-Studio.html', 'Spoken-Classroom.zip':'index.html'}


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def archived(revision, name):
    return subprocess.check_output(['git','show',f'{revision}:{name}'],cwd=ROOT)


@contextmanager
def browser_recipe(revision):
    paths = ['examples/'+name for name in BROWSER]
    tracked = subprocess.check_output(['git','ls-tree','--name-only',revision,'--',*paths],
                                      cwd=ROOT,text=True).splitlines()
    if set(tracked) == set(paths):
        yield None
        return
    if tracked:
        raise ValueError(f'{revision} contains only one of the two browser downloads')
    with tempfile.TemporaryDirectory() as folder:
        with subprocess.Popen(['git','archive',revision],cwd=ROOT,stdout=subprocess.PIPE) as process:
            with tarfile.open(fileobj=process.stdout,mode='r|') as archive:
                archive.extractall(folder,filter='data')
            if process.wait():
                raise ValueError(f'Could not export {revision}')
        yield Path(folder)/'tools/spoken_package.py'


def build_browser_downloads(revision, folder):
    with browser_recipe(revision) as recipe:
        if recipe is None:
            for name in BROWSER:
                (folder/name).write_bytes(archived(revision,'examples/'+name))
        else:
            subprocess.run([sys.executable,recipe,'--both','--output',
                            folder/'Spoken-Classroom.zip'],check=True,stdout=sys.stderr)


def check_browser_downloads(revision, folder):
    matches = {}
    with browser_recipe(revision) as recipe:
        for name,html in BROWSER.items():
            path = folder/name
            if recipe is None:
                matches[name] = digest(path) == hashlib.sha256(archived(revision,'examples/'+name)).hexdigest()
            else:
                command = [sys.executable,recipe,'--check','--output',path]
                if html != 'index.html':
                    command.append('--offline')
                matches[name] = subprocess.run(command,capture_output=True).returncode == 0
    return matches


def freeze(folder, revision, packages, comparison, outputs=ROOT/OUTPUTS):
    page = hashlib.sha256(archived(revision, 'index.html')).hexdigest()
    build_browser_downloads(revision, folder)
    for name, html in BROWSER.items():
        target = folder/name
        with ZipFile(target) as archive:
            if archive.namelist().count(html) != 1 or hashlib.sha256(archive.read(html)).hexdigest() != page:
                raise ValueError(f'{name} does not contain the classroom from {revision}')
    if set(comparison) != set(ANDROID):
        raise ValueError('Expected comparison of ordered bundle and universal APK')
    for name in ANDROID:
        path = OUTPUTS/name
        target = folder/path.name
        shutil.copyfile(outputs/name, target)
        fingerprint = digest(target)
        result = comparison[name]
        package = packages[path.as_posix()]
        if (result['identical'] is not True or result['reference'] != fingerprint or
                result['rebuild'] != fingerprint or package['sha256'] != fingerprint):
            raise ValueError(f'Stale or mismatched Android build evidence for {name}')
        if set(package['embedded']) != {'arm64-v8a','armeabi-v7a'} or any(
                entry['html_sha256'] != page for entry in package['embedded'].values()):
            raise ValueError(f'Wrong embedded classroom for {name}')
    for name in ['LICENSE','NOTICE','MEDIA-NOTICES.txt']:
        (folder/name).write_bytes(archived(revision, name))
    (folder/'REHEARSAL.txt').write_text(
        f'Open Lesson Studio · local rehearsal\nSource revision {revision}\nClassroom SHA-256 {page}\n\n'
        'Keep private pending content and release review. The Android outputs are unsigned build artifacts. '
        'Do not install or submit them as a release. For offline use extract the entire offline ZIP '
        'and open Open-Lesson-Studio.html. The spoken ZIP requires separate model setup.\n',encoding='utf-8')
    for name, data in [('packages',packages),('comparison',comparison)]:
        (folder/(name+'.json')).write_text(json.dumps(data,indent=2)+'\n')
    checksums = ''.join(f'{digest(file)}  {file.name}\n' for file in sorted(folder.iterdir()))
    (folder/'SHA256SUMS').write_text(checksums)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('revision')
    parser.add_argument('packages',type=Path)
    parser.add_argument('comparison',type=Path)
    parser.add_argument('destination',type=Path)
    parser.add_argument('--outputs', type=Path, default=ROOT/OUTPUTS,
                        help='Android build/outputs directory of the verified reference build')
    args = parser.parse_args()
    revision = subprocess.check_output(['git','rev-parse','--verify','--end-of-options',
                                        args.revision+'^{commit}'],cwd=ROOT,text=True).strip()
    if args.destination.exists():
        parser.error('Choose a new directory')
    with tempfile.TemporaryDirectory(dir=args.destination.parent) as work:
        folder = Path(work)/'rehearsal'
        folder.mkdir(mode=0o700)
        freeze(folder, revision, json.loads(args.packages.read_text()), json.loads(args.comparison.read_text()),
               args.outputs)
        folder.rename(args.destination)
    print(f'Prepared {args.destination} from {revision}')
