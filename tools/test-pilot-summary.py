"""Exercise the private observation protocols with synthetic data."""
import csv
import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

SCRIPT = Path(__file__).with_name('summarize-teacher-comparison.py')
spec = importlib.util.spec_from_file_location('pilot_summary',SCRIPT)
pilot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pilot)
FIELDS = pilot.TEMPLATE.read_text(encoding='utf-8').strip().split(',')
PHYSICS_FIELDS = pilot.PHYSICS_TEMPLATE.read_text(encoding='utf-8').strip().split(',')
DATA_FIELDS = pilot.DATA_TEMPLATE.read_text(encoding='utf-8').strip().split(',')


def session(code,route,slot,cards):
    rows = []
    for phase,card in zip(pilot.PHASES,cards,strict=True):
        row = dict.fromkeys(FIELDS,'')
        row.update(session=code,build='33d03fa',route=route,slot=str(slot),phase=phase,card=card,
                   days='7' if phase == 'delayed' else '0',platform='offline_html',
                   access='keyboard',status='done',claim='correct',reason='justified',support='independent')
        if phase == 'immediate':
            row.update(answer_exposed='no',false_correction='no',access_barrier='no')
        if phase == 'delayed':
            row['intervening_practice'] = 'no'
        rows.append(row)
    return rows


def physics_session(code, route, slot, cards):
    rows = session(code, route, slot, cards)
    for row in rows:
        row.pop('claim')
        row.pop('reason')
        row.update(dict.fromkeys(pilot.PHYSICS_SKILLS, '1'))
        row['build'] = '1424bb7e6407148c80d96ea4dcafced5858e399c'
        row['uncertainty_practice'] = 'not_started' if row['phase'] == 'immediate' else ''
    return rows


def computing_session(code, route, slot, cards):
    rows = session(code, route, slot, cards)
    for row in rows:
        row['build'] = 'a2512a755ee34afc1da94fd6a0b626e655307afe'
    return rows


def probability_session(code, route, slot, cards):
    rows = session(code, route, slot, cards)
    for row in rows:
        row['build'] = '09739194075006072bbac14953dba68e67058684'
    return rows


def geometry_session(code, route, slot, cards):
    rows = session(code, route, slot, cards)
    for row in rows:
        row['build'] = 'abfc0f90eaf79975ba26334da3c6d0ba17862509'
        if row['phase'] != 'immediate':
            row['access_barrier'] = 'no'
    return rows


def ecosystems_session(code, route, slot, cards):
    rows = session(code,route,slot,cards)
    for row in rows:
        row.update(build='fc273e12794debe024dff1f7b6123b323e62bfb1',access_barrier='no')
    return rows


def data_session(code, route, slot, cards):
    rows = session(code,route,slot,cards)
    for row in rows:
        row.update(build='2901e0b715b6e5e0eb1e0e7cee44dbe6fd329cac',
                   representation='correct',access_barrier='no')
    return rows


class PilotSummaryTest(unittest.TestCase):
    def parse(self,rows,protocol='matter',*,fields=None):
        if fields is None:
            fields = {'physics': PHYSICS_FIELDS, 'primary-data': DATA_FIELDS}.get(protocol,FIELDS)
        with TemporaryDirectory() as scratch:
            path = Path(scratch)/'observations.csv'
            with path.open('w',newline='',encoding='utf-8') as handle:
                writer = csv.DictWriter(handle,fieldnames=fields)
                writer.writeheader()
                writer.writerows(rows)
            return pilot.read_sessions(path,protocol)

    def test_ecosystems_preserves_access_barriers_and_excludes_prompted_transfer(self):
        first = ecosystems_session('T001','habitat-watches',1,'ABC')
        first[0].update(claim='incorrect',reason='partial')
        first[2].update(days='8',intervening_practice='yes')
        second = ecosystems_session('T002','habitat-watches',2,'BCA')
        second[1].update(support='prompted',access_barrier='yes',false_correction='yes')
        second[2].update(status='missed',days='',claim='',reason='',support='',intervening_practice='unknown')
        third = ecosystems_session('T003','habitat-watches',3,'CAB')
        third[0].update(status='interrupted',claim='',reason='',support='',access_barrier='yes')
        third[2].update(access_barrier='yes')
        group, = pilot.summarize(self.parse(first+second+third,'ecosystems'),'ecosystems')
        self.assertEqual(group['phases']['before']['access_barrier'],{'no':2,'yes':1})
        self.assertEqual(group['phases']['immediate']['independent_correct_and_justified_by_card'],{'B':1,'A':1})
        self.assertEqual(group['phases']['delayed']['status'],{'done':2,'missed':1})
        self.assertEqual(group['paired_with_before']['delayed']['transitions'],{'not_met_to_met':1,'excluded':2})
        self.assertEqual(group['paired_with_immediate']['delayed']['intervening_practice_in_pairs'],{'yes':1,'no':1})
        self.assertEqual(group['completed_delayed_by_days'],{7:1,8:1})
        for key, value, reason in [('access_barrier','','specified phase'),('build','fc273e1','revision hash'),
                                   ('route','hinges','Invalid route'),('card','B','assigned slot')]:
            with self.subTest(field=key), self.assertRaisesRegex(ValueError,reason):
                self.parse([first[0] | {key:value},*first[1:]],'ecosystems')

    def test_matter_tracks_independent_pairs_after_lesson_and_retains_missing_visits(self):
        gained = session('T001','mixing',1,'ABC')
        gained[0].update(claim='incorrect',reason='partial')
        gained[1]['answer_exposed'] = 'yes'
        gained[2]['intervening_practice'] = 'unknown'
        assisted = session('T002','mixing',2,'BCA')
        assisted[1]['support'] = 'prompted'
        absent = session('T003','mixing',3,'CAB')
        absent[2].update(days='',status='missed',claim='',reason='',support='',intervening_practice='unknown')
        rows = gained+assisted+absent+session('T004','boundary',1,'ABC')
        groups = pilot.summarize(self.parse(rows),'matter')
        boundary,mixing = groups
        self.assertEqual(boundary['route'],'boundary')
        self.assertEqual(mixing['activity'],'lesson')
        self.assertEqual(mixing['phases']['delayed']['status'],{'done':2,'missed':1})
        self.assertEqual(mixing['phases']['before']['completed_by_card'],{'A':1,'B':1,'C':1})
        self.assertEqual(mixing['completed_delayed_by_days'],{7:2})
        self.assertEqual(mixing['paired_with_before']['delayed']['transitions'],
                         {'not_met_to_met':1,'met_to_met':1,'excluded':1})
        self.assertEqual(mixing['paired_with_immediate']['delayed'],{
            'transitions':{'met_to_met':1,'excluded':2},
            'lesson_answer_exposure_in_pairs':{'yes':1},
            'intervening_practice_in_pairs':{'unknown':1},
        })
        self.assertNotIn('T001',str(groups))

    def test_each_route_covers_three_card_rotations(self):
        for protocol in ('matter','maths','physics','computing','probability','geometry','ecosystems','primary-data'):
            with self.subTest(protocol=protocol):
                rows = []
                routes = sorted(pilot.PROTOCOLS[protocol][0])
                make_session = {'physics': physics_session, 'computing': computing_session,
                                'probability': probability_session, 'geometry': geometry_session,
                                'ecosystems': ecosystems_session, 'primary-data': data_session}.get(protocol,session)
                for route_number, route in enumerate(routes):
                    for slot, cards in enumerate(pilot.CARDS,1):
                        rows.extend(make_session(f'T{3*route_number+slot:03d}',route,slot,cards))
                self.assertEqual(len(rows),9*len(routes))
                groups = pilot.summarize(self.parse(rows,protocol),protocol)
                self.assertEqual(len(groups),len(routes))
                for group in groups:
                    for phase in pilot.PHASES:
                        self.assertEqual(group['phases'][phase]['assigned'],3)
                        self.assertEqual(group['phases'][phase]['completed_by_card'],{'A':1,'B':1,'C':1})

    def test_primary_data_scores_representation_separately_and_excludes_prompted_or_missing_cards(self):
        first = data_session('T001','picture-key',1,'ABC')
        first[0]['representation'] = 'partial'
        first[2].update(days='9',intervening_practice='yes')
        second = data_session('T002','picture-key',2,'BCA')
        second[1].update(support='prompted',access_barrier='yes')
        second[2].update(days='', status='missed', representation='', claim='', reason='', support='',
                         intervening_practice='unknown')
        group, = pilot.summarize(self.parse(first+second,'primary-data'),'primary-data')
        self.assertEqual(group['phases']['before']['representation'],{'partial':1,'correct':1})
        self.assertEqual(group['phases']['before']['independent_complete'],1)
        self.assertEqual(group['phases']['immediate']['access_barrier'],{'no':1,'yes':1})
        self.assertEqual(group['phases']['immediate']['independent_complete_by_card'],{'B':1})
        comparison = group['paired_with_before']['delayed']
        self.assertEqual(comparison['transitions'],{'not_met_to_met':1,'excluded':1})
        self.assertEqual(comparison['skill_transitions_in_independent_pairs'],{
            'representation':{'partial_to_correct':1},
            'claim':{'correct_to_correct':1},
            'reason':{'justified_to_justified':1},
        })
        self.assertEqual(comparison['intervening_practice_in_pairs'],{'yes':1})
        self.assertEqual(group['completed_delayed_by_days'],{9:1})
        with self.assertRaisesRegex(ValueError,'completed card only'):
            self.parse([*second[:2],second[2] | {'representation':'partial'}],'primary-data')

    def test_computing_keeps_results_and_reasons_separate(self):
        recorded = computing_session('T001','trace',1,'ABC')
        recorded[0]['reason'] = 'partial'
        recorded[1]['answer_exposed'] = 'yes'
        recorded[2].update(days='', status='missed', claim='', reason='', support='',
                           intervening_practice='unknown')
        prompted = computing_session('T002','trace',2,'BCA')
        prompted[1]['support'] = 'prompted'
        group, = pilot.summarize(self.parse(recorded+prompted,'computing'),'computing')
        self.assertEqual(group['phases']['before']['claim'],{'correct':2})
        self.assertEqual(group['phases']['before']['independent_correct_and_justified'],1)
        self.assertEqual(group['paired_with_before']['immediate']['transitions'],
                         {'not_met_to_met':1,'excluded':1})
        self.assertEqual(group['paired_with_before']['immediate']['lesson_answer_exposure_in_pairs'],{'yes':1})
        self.assertEqual(group['phases']['delayed']['status'],{'missed':1,'done':1})
        self.assertEqual(group['paired_with_immediate']['delayed']['transitions'],{'excluded':2})
        with self.assertRaisesRegex(ValueError,'classroom revision hash'):
            self.parse(session('T003','trace',3,'CAB'),'computing')

    def test_probability_requires_reasoning_and_keeps_missed_visits(self):
        recorded = probability_session('T001','simulation',1,'ABC')
        recorded[0]['reason'] = 'partial'
        recorded[2].update(days='', status='missed', claim='', reason='', support='',
                           intervening_practice='unknown')
        assisted = probability_session('T002','simulation',2,'BCA')
        assisted[1]['support'] = 'prompted'
        group, = pilot.summarize(self.parse(recorded+assisted,'probability'),'probability')
        self.assertEqual(group['phases']['before']['claim'],{'correct':2})
        self.assertEqual(group['phases']['before']['independent_correct_and_justified'],1)
        self.assertEqual(group['phases']['delayed']['status'],{'missed':1,'done':1})
        self.assertEqual(group['paired_with_before']['immediate']['transitions'],
                         {'not_met_to_met':1,'excluded':1})
        recorded[0]['build'] = recorded[0]['build'][:7]
        with self.assertRaisesRegex(ValueError,'classroom revision hash'):
            self.parse(recorded,'probability')

    def test_geometry_requires_reasoning_and_keeps_missed_visits(self):
        measured = geometry_session('T001','protractor',1,'ABC')
        measured[0]['reason'] = 'partial'
        measured[2].update(days='',status='missed',claim='',reason='',support='',
                           intervening_practice='unknown',access_barrier='yes')
        prompted = geometry_session('T002','protractor',2,'BCA')
        prompted[1]['support'] = 'prompted'
        group, = pilot.summarize(self.parse(measured+prompted,'geometry'),'geometry')
        self.assertEqual(group['paired_with_before']['immediate']['transitions'],
                         {'not_met_to_met':1,'excluded':1})
        self.assertEqual(group['phases']['delayed']['status'],{'missed':1,'done':1})
        self.assertEqual(group['phases']['delayed']['access_barrier'],{'yes':1,'no':1})
        measured[0]['build'] = measured[0]['build'][:7]
        with self.assertRaisesRegex(ValueError,'classroom revision hash'):
            self.parse(measured,'geometry')

    def test_physics_tracks_separate_skills_in_independent_pairs(self):
        observed = physics_session('T001','circuits',1,'ABC')
        observed[0].update(uncertainty='0', next_test='0')
        observed[1].update(next_test='0', answer_exposed='yes', uncertainty_practice='completed')
        observed[2].update(days='9',intervening_practice='yes')
        assisted = physics_session('T002','circuits',2,'BCA')
        assisted[1].update(support='prompted', uncertainty_practice='started')
        assisted[2].update(dict.fromkeys(pilot.PHYSICS_SKILLS,''))
        assisted[2].update(status='missed',days='',support='',intervening_practice='unknown')
        group, = pilot.summarize(self.parse(observed+assisted,'physics'),'physics')
        self.assertEqual(group['phases']['immediate']['support'],{'independent':1,'prompted':1})
        self.assertEqual(group['phases']['immediate']['independent_by_card'],{'B':1})
        self.assertEqual(group['phases']['immediate']['independent_skills']['uncertainty'],{'1':1})
        self.assertEqual(group['phases']['immediate']['independent_skills']['next_test'],{'0':1})
        self.assertEqual(group['phases']['immediate']['independent_all_four'],0)
        self.assertEqual(group['phases']['delayed']['independent_all_four'],1)
        self.assertEqual(group['phases']['delayed']['status'],{'done':1,'missed':1})
        self.assertEqual(group['completed_delayed_by_days'],{9:1})
        immediate = group['paired_with_before']['immediate']
        self.assertEqual(immediate['transitions'],{'not_met_to_not_met':1,'excluded':1})
        self.assertEqual(immediate['skill_transitions_in_independent_pairs']['uncertainty'],{'0_to_1':1})
        self.assertEqual(immediate['skill_transitions_in_independent_pairs']['next_test'],{'0_to_0':1})
        delayed = group['paired_with_immediate']['delayed']
        self.assertEqual(delayed['transitions'],{'not_met_to_met':1,'excluded':1})
        self.assertEqual(delayed['skill_transitions_in_independent_pairs']['next_test'],{'0_to_1':1})
        self.assertEqual(delayed['intervening_practice_in_pairs'],{'yes':1})
        self.assertEqual(delayed['uncertainty_practice_in_independent_pairs'], {'completed':1})
        self.assertEqual(group['observations']['uncertainty_practice'], {'completed':1,'started':1})
        self.assertNotIn('T001',str(group))
        self.assertNotIn('T002',str(group))

    def test_physics_rejects_legacy_headers_and_incomplete_or_unsupported_scores(self):
        with self.assertRaisesRegex(ValueError,'unmodified observation columns'):
            self.parse(session('T001','circuits',1,'ABC'),'physics',fields=FIELDS)
        for key,value,reason in [('calculation','2','valid calculation'),('model_check','','valid model_check'),
                                 ('build','1424bb7','classroom revision hash'),('status','skipped','valid calculation')]:
            rows = physics_session('T001','momentum',1,'ABC')
            rows[0][key] = value
            with self.subTest(field=key), self.assertRaisesRegex(ValueError,reason):
                self.parse(rows,'physics')

    def test_prior_physics_observations_preserve_unknown_practice(self):
        rows = physics_session('T001','momentum',1,'ABC')
        for row in rows:
            del row['uncertainty_practice']
        records = self.parse(rows,'physics',fields=PHYSICS_FIELDS[:-1])
        group, = pilot.summarize(records,'physics')
        self.assertEqual(group['observations']['uncertainty_practice'],{'unknown':1})
        self.assertEqual(group['paired_with_before']['immediate']['uncertainty_practice_in_independent_pairs'],
                         {'unknown':1})

    def test_physics_rejects_missing_or_inconsistent_practice_evidence(self):
        for index, stage, reason in [(0,'started','only on the immediate row'),
                                     (1,'','only on the immediate row'),
                                     (1,'completed','includes seeing the worked calculations')]:
            rows = physics_session('T001','momentum',1,'ABC')
            rows[index]['uncertainty_practice'] = stage
            with self.subTest(index=index, stage=stage), self.assertRaisesRegex(ValueError,reason):
                self.parse(rows,'physics')

    def test_maths_does_not_count_assisted_transfer_as_independent(self):
        independent = session('T001','rate',1,'ABC')
        independent[2].update(claim='incorrect',reason='justified')
        missed = session('T002','rate',2,'BCA')
        missed[2].update(days='',status='missed',claim='',reason='',support='',intervening_practice='unknown')
        assisted = session('T003','rate',3,'CAB')
        assisted[1]['support'] = 'worked'
        group, = pilot.summarize(self.parse(independent+missed+assisted,'maths'),'maths')
        self.assertEqual(group['paired_with_immediate']['delayed']['transitions'],
                         {'met_to_not_met':1,'excluded':2})
        self.assertEqual(group['paired_with_immediate']['delayed']['intervening_practice_in_pairs'],{'no':1})
        self.assertEqual(group['phases']['delayed']['status'],{'done':2,'missed':1})
        independent[2]['days'] = '0'
        with self.assertRaisesRegex(ValueError,'actual days'):
            self.parse(independent,'maths')

    def test_invalid_card_days_and_missing_phase_are_rejected(self):
        for index,key,value,reason in [(1,'card','A','Card does not match'),(2,'days','0','actual days'),
                                       (1,'platform','android','must agree'),(0,'route','cups','Invalid route')]:
            rows = session('T001','freezing',1,'ABC')
            rows[index][key] = value
            with self.subTest(field=key), self.assertRaisesRegex(ValueError,reason):
                self.parse(rows)
        with self.assertRaisesRegex(ValueError,'Include all three phases'):
            self.parse(session('T001','solution',1,'ABC')[:2])

    def test_teacher_comparison_counts_each_form_and_keeps_practice_with_eligible_pairs(self):
        rows = session('T001','cups',6,'CAB')
        rows[2]['intervening_practice'] = 'yes'
        wrong = session('T002','cups',4,'BCA')
        wrong[1]['claim'] = 'incorrect'
        wrong[2]['support'] = 'prompted'
        report, = pilot.summarize(self.parse(rows+wrong,'teacher-comparison'))
        self.assertEqual(report['activity'],'compare')
        self.assertEqual(report['phases']['immediate']['independent_by_card'],{'A':1,'C':1})
        self.assertEqual(report['phases']['immediate']['independent_correct_and_justified_by_card'],{'A':1,'C':0})
        self.assertEqual(report['paired_with_before']['delayed'],{
            'transitions':{'met_to_met':1,'excluded':1},
            'lesson_answer_exposure_in_pairs':{'no':1},
            'intervening_practice_in_pairs':{'yes':1},
        })
        self.assertNotIn('paired_with_immediate',report)


if __name__ == '__main__':
    unittest.main()
