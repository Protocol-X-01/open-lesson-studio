"""Synthetic computing examples with real local transcription and confirmation."""
import argparse
from review_choice_mic import check_choices

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
group = parser.add_mutually_exclusive_group()
group.add_argument('--fractions',action='store_true',help='Review a changed chart scale and its guided example')
group.add_argument('--secondary',action='store_true')
args = parser.parse_args()
cases = [
    ('england-ks2-computing/2',0,'The doors open at six',
     'Chess matches are on Tuesday.','Chess matches are on Tuesday'),
    ('england-ks2-computing/1',0,'The poem','The recipe.','The recipe'),
    ('us-ks2-computing/0',0,'Stop at the blue gate',
     'Turn right at the bridge.','Turn right at the bridge'),
    ('us-ks2-computing/2',0,'Wait for the reader to select Next',
     'Close the map after twenty seconds.','Close the map after 20 seconds')
]
if args.secondary:
    cases = [
        ('england-ks3-computing/0',0,'5','Six points.','Six points'),
        ('england-ks3-computing/1',2,'00110','Zero zero zero one one.','00011'),
        ('england-ks3-computing/2',0,'0100','Zero one one zero.','0110'),
        ('us-ks3-computing/0',0,'2 entries','Four.','Four'),
        ('us-ks3-computing/1',0,'3 openings','Six packages.','Six packages'),
        ('us-ks3-computing/2',1,'6 students per block','Five pencils.','Five pencils'),
    ]
if args.fractions:
    cases = [
        ('us-ks3-computing/2',2,None,'Three and three quarter blocks.','Three and three quarter blocks'),
        ('us-ks3-computing/2',2,None,'Three and a half blocks.','Three and a half blocks'),
        ('us-ks3-computing/2',2,None,'Three and a quarter blocks.','Three and a quarter blocks'),
        ('us-ks3-computing/2',2,'Three and three quarter blocks','Half a star.','Half a star'),
        ('us-ks3-computing/2',2,'Three and three quarter blocks','A quarter of a star.','A quarter of a star')
    ]
check_choices(f'http://127.0.0.1:{args.port}',cases,'Maya',False,
              {'Three and a half blocks','Three and a quarter blocks'} if args.fractions else set(),'No clear match',
              digit_cases={('us-ks3-computing/0',0)} if args.secondary else None)
