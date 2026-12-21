"""Render the independent primary geometry learner cards for print."""
import argparse
from math import cos, radians, sin
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, letter
from reportlab.pdfgen.canvas import Canvas


# The bearings are measured counterclockwise from the right of the page.
HINGES = [
    ((30,135,54),(100,45,78)),
    ((210,45,55),(280,135,77)),
    ((0,45,78),(155,135,52)),
]
TILES = [
    (('square',31),('slanted',-5),('rectangle',22)),
    (('slanted',14),('rectangle',-25),('square',27)),
    (('rectangle',34),('square',-19),('slanted',-17)),
]
REFLECTIONS = [
    ('horizontal',((1,2),(2,5),(4,4))),
    ('vertical',((2,2),(5,1),(4,4))),
    ('horizontal',((5,6),(7,3),(4,2))),
]
SECTORS = [(12,5),(18,7),(15,6)]
PROTRACTORS = [('left',112),('right',47),('left',132)]
ADJACENT = [(132,47),(156,62),(128,37)]

ROUTES = (
    ('England Year 4', A4, 'England-Year-4-Geometry-Cards.pdf',
     (('Hinges',HINGES),('Tiles',TILES),('Reflection',REFLECTIONS))),
    ('California Grade 4', letter, 'California-Grade-4-Geometry-Cards.pdf',
     (('Sectors',SECTORS),('Protractor',PROTRACTORS),('Adjacent angles',ADJACENT))),
)

INK = colors.HexColor('#18342A')
GREEN = colors.HexColor('#215946')
LIGHT = colors.HexColor('#BECBC3')
MARGIN = 51


def polar(x,y,length,angle):
    return x+length*cos(radians(angle)),y+length*sin(radians(angle))


def text(canvas, x, y, words, *, size=12, bold=False, center=False):
    canvas.setFont('Helvetica-Bold' if bold else 'Helvetica',size)
    canvas.setFillColor(INK)
    if center:
        canvas.drawCentredString(x,y,words)
    else:
        canvas.drawString(x,y,words)


def prompt(canvas,width,y,words):
    canvas.setFont('Helvetica',14)
    limit = width-2*MARGIN
    line = ''
    for word in words.split():
        candidate = (line+' '+word).strip()
        if canvas.stringWidth(candidate,'Helvetica',14) > limit:
            text(canvas,MARGIN,y,line,size=14)
            line, y = word,y-21
        else:
            line = candidate
    text(canvas,MARGIN,y,line,size=14)


def angle(canvas,x,y,start,opening,length,*,label=None):
    canvas.setStrokeColor(INK)
    canvas.setLineWidth(2)
    for direction in (start,start+opening):
        canvas.line(x,y,*polar(x,y,length,direction))
    radius = min(24,length/2.5)
    canvas.setStrokeColor(GREEN)
    canvas.setLineWidth(1)
    canvas.arc(x-radius,y-radius,x+radius,y+radius,startAng=start,extent=opening)
    canvas.setFillColor(INK)
    canvas.circle(x,y,2.6,stroke=0,fill=1)
    if label:
        text(canvas,x,y-95,label,size=14,bold=True,center=True)


def hinges(canvas,width,y,entries):
    for x,label,(start,opening,length) in zip((width*.29,width*.71),('X','Y'),entries,strict=True):
        angle(canvas,x,y-14,start,opening,length,label=label)
    return y-135


def tiles(canvas,width,y,entries):
    patterns = {
        'square': [(-26,-26),(26,-26),(26,26),(-26,26)],
        'rectangle': [(-38,-21),(38,-21),(38,21),(-38,21)],
        'slanted': [(-43,-22),(22,-22),(43,22),(-22,22)],
    }
    for index,(shape,degrees) in enumerate(entries):
        x = width*(index+1)/4
        canvas.saveState()
        canvas.translate(x,y-21)
        canvas.rotate(degrees)
        canvas.setStrokeColor(INK)
        canvas.setLineWidth(2)
        path = canvas.beginPath()
        path.moveTo(*patterns[shape][0])
        for point in patterns[shape][1:]:
            path.lineTo(*point)
        path.close()
        canvas.drawPath(path)
        canvas.restoreState()
        text(canvas,x,y-87,chr(ord('P')+index),size=14,bold=True,center=True)
    return y-119


def reflection(canvas,width,y,entry):
    axis,beads = entry
    cell = 29
    length = 7*cell
    left = (width-length)/2
    top = y
    bottom = top-length
    canvas.setStrokeColor(LIGHT)
    canvas.setLineWidth(.65)
    for i in range(8):
        canvas.line(left+i*cell,bottom,left+i*cell,top)
        canvas.line(left,bottom+i*cell,left+length,bottom+i*cell)
    canvas.setStrokeColor(GREEN)
    canvas.setLineWidth(1.5)
    canvas.setDash(5,3)
    if axis == 'horizontal':
        canvas.line(left,top-3.5*cell,left+length,top-3.5*cell)
    else:
        canvas.line(left+3.5*cell,bottom,left+3.5*cell,top)
    canvas.setDash()
    for i,(row,column) in enumerate(beads):
        x,y = left+(column-.5)*cell,top-(row-.5)*cell
        canvas.setFillColor(colors.white)
        canvas.circle(x,y,8,stroke=0,fill=1)
        text(canvas,x,y-4,chr(ord('A')+i),bold=True,center=True)
    return bottom-31


def protractor(canvas,width,y,entry):
    side,reading = entry
    x = width/2
    y -= 145
    start = 0 if side == 'right' else 180-reading
    angle(canvas,x,y,start,reading,164)
    text(canvas,x-164 if side == 'left' else x+164,y-20,'Start',bold=True,center=True)
    return y-44


def card(canvas,paper,region,route,form,value):
    width,height = paper
    canvas.setStrokeColor(GREEN)
    canvas.setLineWidth(2)
    canvas.line(MARGIN,height-50,width-MARGIN,height-50)
    text(canvas,MARGIN,height-75,region+'  ·  Card '+form,bold=True)
    text(canvas,MARGIN,height-115,route,size=26,bold=True)
    copy = {
        'Hinges':'Which hinge opens through an acute angle, X or Y? Show how you decided.',
        'Tiles':'Which tiles are rectangles? Explain how you checked when they were tilted.',
        'Reflection':'The dashed line is a mirror. Mark where each labelled point lands after reflection. Explain how you checked.',
        'Protractor':'Measure the marked opening with a protractor. Start from the ray labelled Start. Show how you chose the scale.',
    }
    if route == 'Sectors':
        divisions,moves = value
        question = f'A dial has {divisions} equal gaps around one full turn. The pointer moves through {moves} gaps. How many degrees does it turn? Show how you decided.'
    elif route == 'Adjacent angles':
        whole,known = value
        question = f'Two angles next to each other make an opening of {whole} degrees. One angle measures {known} degrees. Find the other angle. Show a check.'
    else:
        question = copy[route]
    prompt(canvas,width,height-148,question)
    draw = {'Hinges':hinges,'Tiles':tiles,'Reflection':reflection,'Protractor':protractor}.get(route)
    working = draw(canvas,width,height-224,value) if draw else height-233
    text(canvas,MARGIN,working,'Show your working',bold=True)
    canvas.setStrokeColor(LIGHT)
    canvas.setLineWidth(.6)
    for y in range(int(working)-31,75,-28):
        canvas.line(MARGIN,y,width-MARGIN,y)
    text(canvas,MARGIN,46,'Open Lesson Studio',size=9)
    canvas.showPage()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path,help='New output directory')
    args = parser.parse_args()
    args.directory.mkdir(mode=0o700)
    for region,paper,filename,routes in ROUTES:
        canvas = Canvas(str(args.directory/filename),pagesize=paper,invariant=True)
        canvas.setTitle(region+' primary geometry learner cards')
        canvas.setAuthor('Open Lesson Studio')
        for route,values in routes:
            for form,value in zip('ABC',values,strict=True):
                card(canvas,paper,region,route,form,value)
        canvas.save()


if __name__ == '__main__':
    main()
