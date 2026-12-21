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
PHYSICS_TEMPLATE = TEMPLATE.with_name('upper-secondary-physics-observations.csv')
DATA_TEMPLATE = TEMPLATE.with_name('primary-data-observations.csv')
PHYSICS_SKILLS = ('calculation', 'model_check', 'uncertainty', 'next_test')
UNCERTAINTY_PRACTICE = 'uncertainty_practice'
PRACTICE_STAGES = {'not_started', 'started', 'completed', 'unknown'}
OPTIONS = {
    'phase': set(PHASES),
    'platform': {'offline_html', 'android', 'local_voice'},
    'access': {'touch', 'keyboard', 'screen_reader', 'mixed', 'other'},
    'status': {'done', 'skipped', 'interrupted', 'missed'},
}
PROTOCOLS = {
    'teacher-comparison': ({'cups', 'tiles', 'editorial'}, 2),
    'matter': ({'barriers', 'solution', 'sequence', 'residue', 'mixing', 'freezing', 'boundary', 'resolution'}, 1),
    'maths': ({'balance', 'brackets', 'equate', 'cancel', 'mapping', 'initial', 'rate', 'interval'}, 1),
    'physics': ({'circuits', 'momentum'}, 1),
    'computing': ({'rule', 'fault', 'priority', 'trace', 'capacity', 'missing'}, 1),
    'probability': ({'sectors', 'overlap', 'batches', 'tally', 'ordered', 'simulation'}, 1),
    'geometry': ({'hinges', 'tiles', 'reflection', 'sectors', 'protractor', 'adjacent'}, 1),
    'ecosystems': ({'food-arrows', 'feeding-roles', 'habitat-watches', 'plant-materials', 'matter-paths', 'returned-materials'}, 1),
    'primary-data': ({'read-time', 'compare-changes', 'estimate-reading', 'picture-key', 'bar-scale', 'combine-categories'}, 1),
}
ACCESS_EVERY_PHASE = {'geometry', 'ecosystems', 'primary-data'}
SCORES = {
    'claim': {'correct', 'incorrect', 'unclear'},
    'reason': {'justified', 'partial', 'absent'},
    'support': {'independent', 'prompted', 'worked'},
}
PHYSICS_SCORES = {key: {'0','1'} for key in PHYSICS_SKILLS} | {'support': SCORES['support']}
DATA_SCORES = SCORES | {'representation': {'correct','partial','incorrect','unclear'}}


def read_sessions(path, protocol='teacher-comparison'):
    routes, activities = PROTOCOLS[protocol]
    options = {**OPTIONS, 'route': routes, 'slot': set(map(str, range(1,len(CARDS)*activities+1)))}
    physics = protocol == 'physics'
    template, scores = {
        'physics': (PHYSICS_TEMPLATE, PHYSICS_SCORES),
        'primary-data': (DATA_TEMPLATE, DATA_SCORES),
    }.get(protocol, (TEMPLATE,SCORES))
    fields = template.read_text(encoding='utf-8').strip().split(',')
    sessions = defaultdict(dict)
    with path.open(newline='', encoding='utf-8-sig') as source:
        rows = csv.DictReader(source)
        legacy_physics = physics and rows.fieldnames == fields[:-1]
        if rows.fieldnames != fields and not legacy_physics:
            raise ValueError('Use the unmodified observation columns.')
        for row in rows:
            def require(condition, message):
                if not condition:
                    raise ValueError(f'Row {rows.line_num}: {message}')

            require(set(row) == set(rows.fieldnames) and None not in row.values(), 'Wrong number of fields.')
            require(re.fullmatch(r'T[0-9]{3,}', row['session']), 'Use a local code such as T001.')
            revision = r'[0-9a-f]{40}' if protocol in {'physics', 'computing', 'probability'} | ACCESS_EVERY_PHASE else r'[0-9a-f]{7,40}'
            require(re.fullmatch(revision, row['build']), 'Use the classroom revision hash.')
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
            for key, values in scores.items():
                require(row[key] in values if completed else not row[key],
                        f'Use a valid {key} for a completed card only.')
            relevant = FLAGS[:3] if phase == 'immediate' else FLAGS[3:] if phase == 'delayed' else ()
            if protocol in ACCESS_EVERY_PHASE and phase != 'immediate':
                relevant += ('access_barrier',)
            for key in FLAGS:
                require(row[key] in {'yes', 'no', 'unknown'} if key in relevant else not row[key],
                        f'Use yes, no or unknown for {key} only at the specified phase.')
            if physics:
                if legacy_physics:
                    row[UNCERTAINTY_PRACTICE] = 'unknown' if phase == 'immediate' else ''
                stage = row[UNCERTAINTY_PRACTICE]
                require(stage in PRACTICE_STAGES if phase == 'immediate' else not stage,
                        'Record uncertainty practice only on the immediate row.')
                require(stage != 'completed' or row['answer_exposed'] == 'yes',
                        'Completing uncertainty practice includes seeing the worked calculations.')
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


def independent(row):
    return row['status'] == 'done' and row['support'] == 'independent'


def criterion(row, physics=False, data=False):
    if not independent(row):
        return 'excluded'
    if physics:
        return 'met' if all(row[key] == '1' for key in PHYSICS_SKILLS) else 'not_met'
    met = row['claim'] == 'correct' and row['reason'] == 'justified'
    return 'met' if met and (not data or row['representation'] == 'correct') else 'not_met'


def paired(group, earlier, later, *, include_practice=False, physics=False, data=False):
    changes, exposure, practice = Counter(), Counter(), Counter()
    uncertainty_practice = Counter()
    skills = {key: Counter() for key in PHYSICS_SKILLS} if physics else (
        {key: Counter() for key in ('representation','claim','reason')} if data else {})
    for session in group:
        first, last = session[earlier], session[later]
        prior, following = criterion(first,physics,data), criterion(last,physics,data)
        if 'excluded' in (prior, following):
            changes['excluded'] += 1
            continue
        changes[prior + '_to_' + following] += 1
        for key, counts in skills.items():
            counts[first[key]+'_to_'+last[key]] += 1
        exposure[session['immediate']['answer_exposed']] += 1
        if physics:
            uncertainty_practice[session['immediate'][UNCERTAINTY_PRACTICE]] += 1
        if include_practice:
            practice[session['delayed']['intervening_practice']] += 1
    result = {'transitions': dict(changes), 'lesson_answer_exposure_in_pairs': dict(exposure)}
    if skills:
        result['skill_transitions_in_independent_pairs'] = {key: dict(counts) for key, counts in skills.items()}
    if physics:
        result['uncertainty_practice_in_independent_pairs'] = dict(uncertainty_practice)
    if include_practice:
        result['intervening_practice_in_pairs'] = dict(practice)
    return result


def summarize(sessions, protocol='teacher-comparison'):
    physics = protocol == 'physics'
    data = protocol == 'primary-data'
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
            summary = {
                'assigned': len(rows),
                'status': dict(Counter(row['status'] for row in rows)),
                'support': dict(Counter(row['support'] for row in rows if row['status'] == 'done')),
                'completed_by_card': dict(Counter(row['card'] for row in rows if row['status'] == 'done')),
                'independent_by_card': dict(Counter(row['card'] for row in rows if independent(row))),
            }
            if physics:
                summary['independent_all_four'] = sum(criterion(row,physics=True) == 'met' for row in rows)
                summary['independent_skills'] = {
                    key: dict(Counter(row[key] for row in rows if independent(row))) for key in PHYSICS_SKILLS
                }
            else:
                summary['claim'] = dict(Counter(row['claim'] for row in rows if row['status'] == 'done'))
                summary['reason'] = dict(Counter(row['reason'] for row in rows if row['status'] == 'done'))
                if data:
                    summary['representation'] = dict(Counter(row['representation'] for row in rows if row['status'] == 'done'))
                correct = Counter(row['card'] for row in rows if criterion(row,data=data) == 'met')
                measure = 'independent_complete' if data else 'independent_correct_and_justified'
                summary[measure] = correct.total()
                summary[measure+'_by_card'] = {card: correct[card] for card in summary['independent_by_card']}
            if protocol in ACCESS_EVERY_PHASE:
                summary['access_barrier'] = dict(Counter(row['access_barrier'] for row in rows))
            phases[phase] = summary
            if phase != 'before':
                pairs[phase] = paired(group,'before',phase,
                                      include_practice=phase == 'delayed',
                                      physics=physics,data=data)

        delays = Counter(int(session['delayed']['days']) for session in group
                         if session['delayed']['status'] == 'done')
        flag_counts = {
            key: dict(Counter(session['immediate' if key in FLAGS[:3] else 'delayed'][key] for session in group))
            for key in FLAGS
        }
        if physics:
            flag_counts[UNCERTAINTY_PRACTICE] = dict(Counter(
                session['immediate'][UNCERTAINTY_PRACTICE] for session in group
            ))
        result.append({
            'build': build, 'route': route, 'platform': platform, 'activity': activity,
            'phases': phases, 'paired_with_before': pairs, 'completed_delayed_by_days': dict(sorted(delays.items())),
            'observations': flag_counts,
        })
        if protocol != 'teacher-comparison':
            result[-1]['paired_with_immediate'] = {
                'delayed': paired(group,'immediate','delayed',include_practice=True,physics=physics,data=data),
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
