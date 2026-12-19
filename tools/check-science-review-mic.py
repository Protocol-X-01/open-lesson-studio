"""Check speech confirmation during an ungraded example in each science course."""
import argparse
from contextlib import redirect_stdout
import json
from pathlib import Path
from review_choice_mic import check_choices

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--report',type=Path,required=True)
parser.add_argument('--energy',action='store_true',help='Exercise England KS4 and California high school energy quantities')
args = parser.parse_args()
cases = [
    ('england-ks2-science/0',1,'A bright circle','In the middle.','In the middle'),
    ('us-ks2-science/2',2,'Move a magnet beside the boat along the outside of a thin plastic tank',
     'A paper flag.','A paper flag'),
    ('england-ks3-science/0',0,'Thirteen hours','Nine hours.','Nine hours'),
    ('us-ks3-science/0',0,'Two meters','Twenty-three meters.','Twenty-three meters')
]
if args.energy:
    cases = [
        ('england-ks4-science/0',1,'Joules','Twenty-eight joules.','28 J'),
        ('us-ks4-science/1',0,'Near the reservoir’s start','Twenty-two degrees Celsius.','22 °C'),
        ('us-ks4-science/2',2,'Fifty joules','Decrease by thirty-two joules.','Decrease by 32 J')
    ]
with args.report.open('x') as output, redirect_stdout(output):
    check_choices(f'http://127.0.0.1:{args.port}',cases,'Maya',False,set(),'No clear match')
rows = [json.loads(row) for row in args.report.read_text().splitlines()]
assert len(rows)==len(cases)
assert all(row['preview']==row['target'] for row in rows),rows
print(f'All {len(cases)} synthetic speech previews matched before confirmation.')
