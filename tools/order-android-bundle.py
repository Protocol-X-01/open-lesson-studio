"""Write a separate, repeatable unsigned AAB for rehearsal before signing."""
import argparse
import hashlib
from pathlib import Path
import shutil
import tempfile
from zipfile import ZipFile, ZipInfo


def contents(archive):
    hashes = {}
    for info in archive.infolist():
        if info.filename in hashes:
            raise ValueError('Duplicate bundle entry: '+info.filename)
        with archive.open(info) as stream:
            hashes[info.filename] = hashlib.file_digest(stream,'sha256').hexdigest()
    return hashes


def order(source, output):
    if source.suffix != '.aab' or output.suffix != '.aab' or source.resolve() == output.resolve():
        raise ValueError('Expected separate input and output bundle paths')
    output.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(source) as original, tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        names = original.namelist()
        if any(name.upper().startswith('META-INF/') for name in names):
            raise ValueError('Only unsigned Gradle bundles without root META-INF entries are supported')
        if not {'BundleConfig.pb','base/manifest/AndroidManifest.xml'}.issubset(names):
            raise ValueError('Missing bundle configuration or base manifest')
        expected = contents(original)
        target = Path(tmp)/output.name
        with ZipFile(target,'w') as ordered:
            for name in sorted(names):
                info = original.getinfo(name)
                # ZipInfo supplies a fixed DOS epoch instead of the local clock.
                entry = ZipInfo(name)
                entry.compress_type = info.compress_type
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                with original.open(info) as src, ordered.open(entry,'w') as dst:
                    shutil.copyfileobj(src,dst,1024*1024)
        with ZipFile(target) as check:
            if check.namelist() != sorted(names) or contents(check) != expected:
                raise ValueError('Bundle contents changed during ordering')
        target.replace(output)
        print(f'Verified {len(names)} bundle payloads in {output}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    args = parser.parse_args()
    order(args.input,args.output)
