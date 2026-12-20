"""Exercise upload checks on a synthetic archive and ephemeral keys only."""
from hashlib import sha256
from pathlib import Path
import secrets
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

source = Path(__file__).with_name('CheckUpload.java').resolve()


def run(*args):
    return subprocess.check_output(args, stderr=subprocess.STDOUT)


def fixture(path, body):
    with ZipFile(path, 'w') as archive:
        archive.writestr('base/manifest/AndroidManifest.xml', b'fake manifest')
        archive.writestr('BundleConfig.pb', b'fake config')
        archive.writestr('base/dex/classes.dex', body)


with TemporaryDirectory() as folder:
    root = Path(folder)
    store, secret = root/'test.p12', root/'pass'
    secret.write_text(secrets.token_hex(32))
    options = ['-keystore',store,'-storepass:file',secret]
    run('javac','-d',root,source)
    run('keytool','-genkeypair',*options,'-alias','test','-keyalg','RSA',
        '-dname','CN=Classroom disposable test','-validity','1')
    pin = sha256(run('keytool','-exportcert',*options,'-alias','test')).hexdigest()
    unsigned = root/'unsigned.aab'
    signed = root/'signed.aab'
    fixture(unsigned,b'test')
    fingerprint = sha256(unsigned.read_bytes()).hexdigest()

    def verify(path, error=None, cert=pin, reference=fingerprint):
        result = subprocess.run(['java','-cp',root,'CheckUpload',unsigned,path,reference,cert],
                                capture_output=True, text=True)
        if error is None:
            if result.returncode or 'Verified 3 payloads' not in result.stdout:
                raise RuntimeError(result.stderr or result.stdout)
        elif not result.returncode or error not in result.stderr:
            raise RuntimeError(f'Expected rejection for {error}. Got {result.stderr or result.stdout}')
        print('Rejected '+error if error else 'Accepted matching signed payloads')

    run('jarsigner',*options,'-signedjar',signed,unsigned,'test')
    verify(signed)
    verify(signed,cert='0'*64,error='Unexpected upload certificate')
    verify(signed,reference='0'*64,error='Unexpected reference hash')
    verify(unsigned,'Expected one signer')
    other = root/'other.aab'
    fixture(other,b'changed')
    run('jarsigner',*options,other,'test')
    verify(other,'Payload differs')
    damaged = root/'damaged.aab'
    with ZipFile(signed) as original, ZipFile(damaged,'w') as target:
        for name in original.namelist():
            target.writestr(name, b'broken' if name.endswith('.dex') else original.read(name))
    verify(damaged,'digest error')
    with ZipFile(signed,'a') as archive:
        archive.writestr('base/assets/extra',b'extra')
    verify(signed,'Expected one signer')
