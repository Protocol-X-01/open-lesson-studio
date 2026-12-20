"""Exercise synthetic spoken quantities and deliberate distractors during guided practice."""
import argparse
from review_choice_mic import check_choices

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure',action='store_true')
args=parser.parse_args()
cases=[
    ('england-ks3-mathematics/0',0,'32 m','Forty-two metres.','42 metres'),
    ('england-ks3-mathematics/1',0,'9 cm','Six centimetres.','6 cm'),
    ('england-ks3-mathematics/2',0,'200 square metres','Thirty square metres.','30 square metres'),
    ('us-ks3-mathematics/0',0,'32 bags','One point five gallons.','1.5 gallons'),
    ('us-ks3-mathematics/1',1,'$27','Twenty-eight dollars.','$28'),
    ('us-ks3-mathematics/2',1,'15%','Twelve point five percent.','12.5%')
]
check_choices(f'http://127.0.0.1:{args.port}',cases,'Maya',args.measure,set(),'No clear match',require_match=True)
