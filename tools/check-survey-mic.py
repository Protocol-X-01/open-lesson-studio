"""Check median, rates, fees and a deliberately incorrect crossover with synthetic speech."""
import argparse
from review_choice_mic import check_choices

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure',action='store_true')
args = parser.parse_args()
cases = [
    ('england-ks4-mathematics/1',0,'11 minutes','Fifteen point five centimetres.','15.5 cm'),
    ('england-ks4-mathematics/1',1,'12 minutes','Nine points.','9 points'),
    ('us-ks4-mathematics/0',0,'12 + 2d','Twenty-four dollars.','$24'),
    ('us-ks4-mathematics/1',0,'$8 per hour','Fifteen dollars per hour.','$15 per hour'),
    ('us-ks4-mathematics/1',1,'−4 gallons per minute','Negative three gallons per minute.','Negative 3 gallons per minute'),
    ('us-ks4-mathematics/2',2,'6 visits','Four visits.','4 visits')
]
check_choices(f'http://127.0.0.1:{args.port}',cases,'Maya',args.measure,set(),'No clear match',require_match=True)
