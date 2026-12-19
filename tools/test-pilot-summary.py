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


class PilotSummaryTest(unittest.TestCase):
    def parse(self,rows,protocol='matter'):
        with TemporaryDirectory() as scratch:
            path = Path(scratch)/'observations.csv'
            with path.open('w',newline='',encoding='utf-8') as handle:
                writer = csv.DictWriter(handle,fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(rows)
            return pilot.read_sessions(path,protocol)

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

    def test_all_six_routes_cover_three_card_rotations(self):
        for protocol in ('matter','maths'):
            with self.subTest(protocol=protocol):
                rows = []
                for route_number, route in enumerate(sorted(pilot.PROTOCOLS[protocol][0])):
                    for slot, cards in enumerate(pilot.CARDS,1):
                        rows.extend(session(f'T{3*route_number+slot:03d}',route,slot,cards))
                self.assertEqual(len(rows),54)
                groups = pilot.summarize(self.parse(rows,protocol),protocol)
                self.assertEqual(len(groups),6)
                for group in groups:
                    for phase in pilot.PHASES:
                        self.assertEqual(group['phases'][phase]['assigned'],3)
                        self.assertEqual(group['phases'][phase]['completed_by_card'],{'A':1,'B':1,'C':1})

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

    def test_original_comparison_keeps_its_six_slot_rotation_and_reports(self):
        rows = session('T001','cups',6,'CAB')
        reports = pilot.summarize(self.parse(rows,'teacher-comparison'))
        self.assertEqual(reports[0]['activity'],'compare')
        self.assertEqual(reports[0]['paired_with_before']['delayed'],
                         {'transitions':{'met_to_met':1},'lesson_answer_exposure_in_pairs':{'no':1}})
        self.assertNotIn('paired_with_immediate',reports[0])


if __name__ == '__main__':
    unittest.main()
