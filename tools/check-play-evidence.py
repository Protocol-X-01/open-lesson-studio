"""Compare a frozen rehearsal, rights decisions and a fetched public privacy page."""
import argparse
import csv
from hashlib import file_digest
from importlib import import_module
import json
from pathlib import Path
import subprocess

from spoken_package import RUNTIME


ROOT = Path(__file__).resolve().parents[1]
rights = import_module('check-rights-decisions')
BROWSER = ('Open-Lesson-Studio-offline.zip', 'Spoken-Classroom.zip')
REVIEWED_PATHS = (
    'index.html', 'template.html', 'privacy.html', ':(top,glob)*.js', ':(top,glob)*.css',
    'app', 'assets', 'courses', 'curriculum', *RUNTIME,
    'tools/spoken_package.py', 'docs/spoken-quickstart.txt', 'tools/build-android.sh',
    'tools/order-android-bundle.py', 'store/play/listing.md',
    'store/play/screenshots', ':(glob)store/play/*.png',
)


def git(*arguments):
    return subprocess.check_output(['git', *arguments], cwd=ROOT, text=True).strip()


def git_digest(revision, path):
    command = ['git', 'show', f'{revision}:{path}']
    with subprocess.Popen(command, cwd=ROOT, stdout=subprocess.PIPE) as process:
        digest = file_digest(process.stdout, 'sha256').hexdigest()
        if process.wait():
            raise ValueError(f'Missing {path} at {revision}')
    return digest


def inspect(rehearsal, inventory, summary, public_policy, revision):
    revision = git('rev-parse', '--verify', '--end-of-options', revision+'^{commit}')
    summary_bytes = summary.read_bytes()
    recorded = rights.audit(inventory, summary, rehearsal)
    baseline = recorded['revision']
    if summary.read_bytes() != summary_bytes:
        raise ValueError('The retained summary changed during verification.')
    pinned = json.loads(summary_bytes)
    differences = git('diff', '--name-only', '--no-renames', baseline, revision, '--', *REVIEWED_PATHS)
    files_changed = differences.splitlines()
    archive_matches = {
        name: git_digest(revision, 'examples/'+name) == pinned['distribution']['sha256'][name]
        for name in BROWSER
    }
    candidate_policy = git_digest(baseline, 'privacy.html')
    intended_policy = git_digest(revision, 'privacy.html')
    with public_policy.open('rb') as stream:
        observed_policy = file_digest(stream, 'sha256').hexdigest()
    return {
        'rehearsal_revision': baseline,
        'intended_revision': revision,
        'bundle_sha256': recorded['bundle_sha256'],
        'changed_reviewed_paths': files_changed,
        'frozen_browser_downloads_match_intended_source': archive_matches,
        'rights_pending_rows': recorded['pending_rows'],
        'rights_counts': recorded['counts'],
        'privacy': {
            'rehearsal_sha256': candidate_policy,
            'intended_sha256': intended_policy,
            'supplied_public_copy_sha256': observed_policy,
            'supplied_copy_matches_rehearsal': observed_policy == candidate_policy,
            'supplied_copy_matches_intended_source': observed_policy == intended_policy,
        },
        'checks_match': (
            not files_changed and all(archive_matches.values())
            and recorded['all_decisions_recorded']
            and observed_policy == candidate_policy == intended_policy
        ),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('rehearsal', type=Path)
    parser.add_argument('inventory', type=Path)
    parser.add_argument('summary', type=Path, help='Separately retained rights summary')
    parser.add_argument('public_policy', type=Path, help='Saved successful response from the listed privacy URL')
    parser.add_argument('--revision', default='HEAD', help='Intended committed source, default HEAD')
    args = parser.parse_args()
    try:
        result = inspect(args.rehearsal, args.inventory, args.summary, args.public_policy, args.revision)
    except (OSError, ValueError, KeyError, TypeError, csv.Error, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=2))
    return 0 if result['checks_match'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
