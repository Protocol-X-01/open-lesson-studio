"""Measure length cues independent of shuffle order. Supply older course files for a baseline."""
import argparse
import json
from pathlib import Path
from collections import Counter

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--pathways',type=Path,default=Path(__file__).resolve().parents[1]/'courses/pathways.json')
parser.add_argument('--evidence',action='store_true',help='Measure the separate Find the evidence rotations')
parser.add_argument('--subject',default='English')
parser.add_argument('--shared',type=Path,nargs='*',default=[])
args = parser.parse_args()
rows=[]
for source in [args.pathways,*args.shared]:
    for course in json.loads(source.read_text()):
        if course['subject']!=args.subject:
            continue
        for lesson in course['lessons']:
            source_review = lesson.get('coach',{}).get('reading',{}) if args.evidence else lesson
            review=source_review.get('review')
            if not review:
                continue
            for card in (review,review['alternate'],review['extension']):
                rows.append((course.get('path','shared'),card))
if not rows:
    parser.error('No written reviews for that subject in the supplied files')

def measure(labels):
    result={}
    for unit,length in [('characters',len),('words',lambda s:len(s.split()))]:
        scores=Counter()
        for choices in labels:
            sizes=[length(s) for s in choices]
            # Each tied position has the same probability of picking the key.
            for rank,size in enumerate(sorted(sizes)):
                if size==sizes[0]:
                    scores[rank]+=1/sizes.count(size)
        result[unit]=[round(scores[i],2) for i in range(len(labels[0]))]
    return result

total = 'all' if args.shared else 'both'
for path in ['england','us','shared',total]:
    cards=[c for country,c in rows if path in [country,total]]
    if not cards:
        continue
    initial=[[c['answer'],*c['alternatives']] for c in cards]
    reasons=[[c['reasoning'][key] for key in ['answer','alternative']] for c in cards]
    report=dict(path=path,cards=len(cards),answer=measure(initial),reason=measure(reasons))
    if args.evidence:
        positions=Counter()
        for card,phrases in zip(cards,initial,strict=True):
            passage=card["prompt"].split("”")[0]
            if any(passage.count(phrase)!=1 for phrase in phrases):
                raise ValueError("Expected one occurrence per phrase: "+passage)
            positions[sorted(phrases,key=passage.index).index(card["answer"])]+=1
        report["passage_order"]=[positions[i] for i in range(3)]
    print(json.dumps(report))
