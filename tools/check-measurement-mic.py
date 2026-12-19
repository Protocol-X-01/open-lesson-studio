"""Measure spoken California length, count and volume choices with synthetic voices."""
import argparse
from review_choice_mic import check_choices

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure-only',action='store_true')
parser.add_argument('--fresh',action='store_true')
args = parser.parse_args()
early = 'us-ks1-mathematics/'
upper = 'us-ks2-mathematics/'
cases = [
    (upper+'1',0,None,'Fifty-four cubic inches.','54 cubic inches'),
    (upper+'1',0,None,'Fifty-four square inches.','54 square inches'),
    (upper+'1',0,None,'Fifty-four inches.',None),
    (upper+'1',0,None,'Fifty-four.',None),
    (upper+'1',0,'54 cubic inches','Twenty-eight cubic inches.','28 cubic inches'),
    (upper+'2',0,None,'Thirty-two cubic feet.','32 cubic feet'),
    (early+'0',0,None,'A four foot tape.','4-foot tape'),
    (early+'0',1,'34 inches','A twenty-three inch board.','A 23-inch board'),
    (early+'1',0,None,'Fifteen feet.','15 feet'),
    (upper+'0',0,None,'Four rows.','4 rows'),
]
if args.fresh:
    cases = [
        (early+'0',2,None,'A three foot ruler.','A 3-foot ruler'),
        (early+'1',1,None,'Six yards.','6 yards'),
        (early+'1',2,None,'Six tiles.','6 tiles'),
        (upper+'0',2,None,'Thirty-eight cubes.','38 cubes'),
        (upper+'1',1,None,'Six layers.','6 layers'),
        (upper+'1',2,None,'Three inches.','3 inches'),
        (upper+'2',2,'54 cubic feet','Twenty-eight cubic feet.','28 cubic feet'),
        (upper+'2',2,None,'Fifty-four square feet.',None),
    ]
check_choices(f'http://127.0.0.1:{args.port}',cases,'Anika' if args.fresh else 'Daniel',
              args.measure_only,{'54 square inches'},'unit')
