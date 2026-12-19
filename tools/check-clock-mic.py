"""Measure natural clock choices with synthetic speech, then check edits and confirmation."""
import argparse
from review_choice_mic import check_choices

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--port',type=int,required=True)
parser.add_argument('--measure-only',action='store_true')
group = parser.add_mutually_exclusive_group()
group.add_argument('--transfer',action='store_true',help='Third voice on additional times')
group.add_argument('--fresh',action='store_true',help='Different voice and held-out times')
args = parser.parse_args()
origin = f'http://127.0.0.1:{args.port}'
cases = [
    (0,0,None,'Nine oh eight p.m.','9:08 pm'),
    (0,0,'9:08 pm','Seven forty-two p.m.','7:42 pm'),
    (0,1,'18:25','Sixteen thirty-seven.','16:37'),
    (0,2,'00:15','Zero zero forty-eight.','00:48'),
    (1,0,None,'Thirty-eight minutes.','38 minutes'),
    (1,1,None,'Fourteen thirty-five.','14:35'),
    (2,0,None,'Thirteen oh three.','13:03'),
    (2,1,None,'Seventeen oh four.','17:04'),
    (0,0,None,'Nine oh eight.',None),
    (0,0,'9:08 pm','Seven forty-two.',None)
]
if args.fresh:
    cases = [
        (0,1,None,'Eighteen twenty-five.','18:25'),
        (0,2,None,'Zero zero fifteen.','00:15'),
        (1,2,None,'Twenty-five minutes.','25 minutes'),
        (2,2,None,'Sixteen fifty-two.','16:52'),
        (2,0,'13:03','Nine forty-nine.','09:49'),
        (1,1,'14:35','Sixteen forty-two.','16:42'),
        (0,0,None,'Nine oh eight a.m.','9:08 am'),
        (0,0,None,'Eleven oh eight.',None)
    ]
if args.transfer:
    cases = [
        (2,1,'17:01','Thirteen fifty-six.','13:56'),
        (2,2,'16:52','Eleven thirty-five.','11:35'),
        (1,2,'25 minutes','Sixteen minutes.','16 minutes'),
        (0,0,'9:08 pm','Seven thirty p.m.','7:30 pm'),
        (0,0,'9:08 pm','Seven thirty.',None)
    ]
teacher = 'Anika' if args.transfer else 'Maya' if args.fresh else 'Daniel'
check_choices(origin, [('england-ks2-mathematics/'+str(i),*case) for i,*case in cases],
              teacher,args.measure_only,{'17:04','9:08 am'},'Include am or pm')
