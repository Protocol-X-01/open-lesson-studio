"""Validate and summarise private observations from a classroom pilot."""

import argparse
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
import re

PHASES = ('before', 'immediate', 'delayed')
CARDS = ('ABC', 'BCA', 'CAB')
FLAGS = ('answer_exposed', 'false_correction', 'access_barrier', 'intervening_practice')
TEMPLATE = (Path(__file__).resolve().parents[1] / 'docs/evaluation/teacher-comparison-observations.csv')
OPTIONS = {
    'phase': set(PHASES),
    'platform': {'offline_html', 'android', 'local_voice'},
    'access': {'touch', 'keyboard', 'screen_reader', 'mixed', 'other'},
    'status': {'done', 'skipped', 'interrupted', 'missed'},
}
PROTOCOLS = {
    'teacher-comparison': ({'cups', 'tiles', 'editorial'}, 2),
    'matter': ({'barriers', 'solution', 'sequence', 'mixing', 'freezing', 'boundary'}, 1),
    'maths': ({'balance', 'brackets', 'equate', 'mapping', 'initial', 'rate'}, 1),
}
SCORES = {
    'claim': {'correct', 'incorrect', 'unclear'},
    'reason': {'justified', 'partial', 'absent'},
    'support': {'independent', 'prompted', 'worked'},
}


def read_sessions(path, protocol='teacher-comparison'):
    routes, activities = PROTOCOLS[protocol]
    options = {**OPTIONS, 'route': routes, 'slot': set(map(str, range(1,len(CARDS)*activities+1)))}
    fields = TEMPLATE.read_text(encoding='utf-8').strip().split(',')
    sessions = defaultdict(dict)
    with path.open(newline='', encoding='utf-8-sig') as source:
        rows = csv.DictReader(source)
        if rows.fieldnames != fields:
            raise ValueError('Use the unmodified observation columns.')
        for row in rows:
            def require(condition, message):
                if not condition:
                    raise ValueError(f'Row {rows.line_num}: {message}')

            require(set(row) == set(fields) and None not in row.values(), 'Wrong number of fields.')
            require(re.fullmatch(r'T[0-9]{3,}', row['session']), 'Use a local code such as T001.')
            require(re.fullmatch(r'[0-9a-f]{7,40}', row['build']), 'Use the classroom revision hash.')
            for key, values in options.items():
                require(row[key] in values, f'Invalid {key}.')
            phase = row['phase']
            slot = int(row['slot'])
            require(row['card'] == CARDS[(slot - 1) // activities][PHASES.index(phase)],
                    'Card does not match the assigned slot and phase.')
            completed = row['status'] == 'done'
            if phase == 'delayed':
                pattern = r'[1-9][0-9]*' if protocol != 'teacher-comparison' else r'0|[1-9][0-9]*'
                valid_days = (re.fullmatch(pattern, row['days']) if completed else not row['days'])
                require(valid_days, 'Use the actual days for a completed later visit and leave missing visits blank.')
            else:
                require(row['days'] == '0', 'Use zero days for the first visit.')
            for key, values in SCORES.items():
                require(row[key] in values if completed else not row[key],
                        f'Use a valid {key} for a completed card only.')
            relevant = FLAGS[:3] if phase == 'immediate' else FLAGS[3:] if phase == 'delayed' else ()
            for key in FLAGS:
                require(row[key] in {'yes', 'no', 'unknown'} if key in relevant else not row[key],
                        f'Use yes, no or unknown for {key} only at the specified phase.')
            session = sessions[row['session']]
            require(phase not in session, 'A session can have only one row per phase.')
            if session:
                first = next(iter(session.values()))
                require(all(row[key] == first[key] for key in ('build', 'route', 'slot', 'platform')),
                        'Build, route, slot and platform must agree across the session.')
            session[phase] = row
    if any(set(session) != set(PHASES) for session in sessions.values()):
        raise ValueError('Include all three phases for each session. Give missing visits an explicit status.')
    return sessions.values()


def criterion(row):
    if row['status'] != 'done' or row['support'] != 'independent':
        return 'excluded'
    return 'met' if row['claim'] == 'correct' and row['reason'] == 'justified' else 'not_met'


def paired(group, earlier, later, *, include_practice=False):
    changes, exposure, practice = Counter(), Counter(), Counter()
    for session in group:
        prior, following = criterion(session[earlier]), criterion(session[later])
        if 'excluded' in (prior, following):
            changes['excluded'] += 1
            continue
        changes[prior + '_to_' + following] += 1
        exposure[session['immediate']['answer_exposed']] += 1
        if include_practice:
            practice[session['delayed']['intervening_practice']] += 1
    result = {'transitions': dict(changes), 'lesson_answer_exposure_in_pairs': dict(exposure)}
    if include_practice:
        result['intervening_practice_in_pairs'] = dict(practice)
    return result


def summarize(sessions, protocol='teacher-comparison'):
    groups = defaultdict(list)
    for session in sessions:
        before = session['before']
        activity = 'lesson'
        if protocol == 'teacher-comparison':
            activity = 'single' if int(before['slot']) % 2 else 'compare'
        groups[before['build'], before['route'], before['platform'], activity].append(session)

    result = []
    for (build, route, platform, activity), group in sorted(groups.items()):
        phases = {}
        pairs = {}
        for phase in PHASES:
            rows = [session[phase] for session in group]
            phases[phase] = {
                'assigned': len(rows),
                'status': dict(Counter(row['status'] for row in rows)),
                'claim': dict(Counter(row['claim'] for row in rows if row['status'] == 'done')),
                'reason': dict(Counter(row['reason'] for row in rows if row['status'] == 'done')),
                'support': dict(Counter(row['support'] for row in rows if row['status'] == 'done')),
                'independent_correct_and_justified': sum(criterion(row) == 'met' for row in rows),
                'completed_by_card': dict(Counter(row['card'] for row in rows if row['status'] == 'done')),
            }
            if phase != 'before':
                pairs[phase] = paired(group,'before',phase,
                                      include_practice=protocol != 'teacher-comparison' and phase == 'delayed')

        delays = Counter(int(session['delayed']['days']) for session in group
                         if session['delayed']['status'] == 'done')
        flag_counts = {
            key: dict(Counter(session['immediate' if key in FLAGS[:3] else 'delayed'][key] for session in group))
            for key in FLAGS
        }
        result.append({
            'build': build, 'route': route, 'platform': platform, 'activity': activity,
            'phases': phases, 'paired_with_before': pairs, 'completed_delayed_by_days': dict(sorted(delays.items())),
            'observations': flag_counts,
        })
        if protocol != 'teacher-comparison':
            result[-1]['paired_with_immediate'] = {
                'delayed': paired(group,'immediate','delayed',include_practice=True),
            }
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('observations', type=Path)
    parser.add_argument('--protocol', choices=PROTOCOLS, default='teacher-comparison')
    args = parser.parse_args()
    try:
        print(json.dumps(summarize(read_sessions(args.observations,args.protocol),args.protocol), indent=2))
    except (OSError, ValueError, csv.Error) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
