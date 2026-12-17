"""Build public/data/exercises.json and image sprite sheets from free-exercise-db (public domain).
Usage: python3 -I scripts/build_data.py <path-to-free-exercise-db>"""
import json, re, sys, os
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(sys.argv[0])), '..', 'public')
W, H, COLS, ROWS = 480, 320, 4, 8
data = json.load(open(os.path.join(SRC, 'dist/exercises.json')))

def has(p, s): return re.search(p, s, re.I) is not None

def groups(e):
    n, pm, g = e['name'], e['primaryMuscles'][0], []
    if pm == 'chest':
        g = ['Chest']
        push = has(r'push.?up', n)
        if (has('incline', n) and not push) or (push and has('decline|feet elevated', n)) or has('low cable cross', n): g.append('Upper Chest')
        elif has('decline|dip', n) or (push and has('incline', n)): g.append('Lower Chest')
    elif pm == 'shoulders':
        g = ['Shoulders']
        if has('rear|reverse fl|face pull|back fl|pull apart|reverse machine', n): g.append('Rear Delts')
        elif has('lateral|side raise|side lat|upright row|scaption|deltoid raise', n) and not has('rotation', n): g.append('Side Delts')
        elif has('press|front.*raise|front plate|jerk|arnold|thruster', n): g.append('Front Delts')
    elif pm == 'abdominals':
        g = ['Obliques'] if has('oblique|side|twist|chop|windmill|heel touch|pallof|cross.body|air bike|judo|landmine 180', n) else ['Abs']
    elif pm == 'lats': g = ['Back', 'Lats']
    elif pm == 'middle back': g = ['Back', 'Upper Back']
    elif pm == 'lower back': g = ['Back']
    elif pm == 'traps': g = ['Back', 'Traps']
    elif pm in ('adductors',): g = []
    elif pm == 'abductors': g = ['Glutes']
    elif pm == 'neck': g = []
    else: g = [{'biceps':'Biceps','triceps':'Triceps','forearms':'Forearms','quadriceps':'Quadriceps','hamstrings':'Hamstrings','glutes':'Glutes','calves':'Calves'}[pm]]
    if e['category'] in ('olympic weightlifting','strongman','cardio') or has(r'thruster|burpee|clean and|get.up|man maker|snatch', n): g.append('Full Body')
    return g

# Everything a movement needs. A user must own ALL tags before it is ever suggested.
BASE = {'body only':'bodyweight','dumbbell':'dumbbell','barbell':'barbell','e-z curl bar':'barbell','cable':'cable','bands':'bands',
        'kettlebells':'kettlebell','machine':'machine','foam roll':'extra','medicine ball':'extra','exercise ball':'extra','other':'extra',None:'bodyweight'}
def needs(e):
    n = e['name']; t = n + ' ' + ' '.join(e['instructions']); r = {BASE[e.get('equipment')]}
    if has('smith', n) or (e.get('equipment')=='machine' and has('smith machine', t)): r.discard('machine'); r.discard('barbell'); r.add('smith')
    if has(r'\bbench(es)?\b', t) and not has(r'^(leg press|seated calf raise)$', n) or has(r'\bincline\b|\bdecline\b', n) and e.get('equipment') in ('dumbbell','barbell','cable','e-z curl bar'): r.add('bench')
    if has(r'pull.?up|chin.?up|chins\b|muscle up', n) or has(r'pull.?up bar|chin.?up bar|hang(ing)? (from|on) (a|the) .{0,20}bar|hanging', t) and e.get('equipment') in ('body only','other',None): r.add('pullupbar')
    if e.get('equipment') in ('body only', None):
        # "body only" in the source sometimes still needs kit
        if has(r'\bbar\b|barbell', t) and 'pullupbar' not in r: r.add('extra')
        if has(r'\bbox\b|boxes|parallel bars?|\bdip(s| station| machine)?\b|\brings?\b|\brope\b|partner|spotter|\bplatform\b|\bsled\b|\bchair\b|\bstep\b(?! forward| back)|hurdle|\bcones?\b|\bball\b(?!s of)|\bstraps?\b|harness|roller|machine|apparatus|\bpad\b|treadmill|\bbike\b|bicycle(?!s? (crunch|kick))|\bplate\b|\bweight(s)?\b(?! on| onto| off| to| back| forward| evenly| into| through| shift)|\bpole\b|\bpost\b|\bband\b|dumbbell|kettlebell|\brack\b|\bbeam\b|\btable\b|\bsturdy\b', t) and n not in ('Pushups','Plank','Bodyweight Squat','Crunches'): 
            if not (r & {'bench','pullupbar'} and not has('parallel bars?|partner|ball|band|dumbbell|kettlebell|plate', t)): r.add('extra')
    else:
        if has(r'\bbands?\b', n): r.add('bands')
        if has('partner|chains|exercise ball|physioball|bosu|board|\bbox\b|suspended|\bsled\b|sandbag', n): r.add('extra')
    if len(r) > 1: r.discard('bodyweight')
    return sorted(r)

# Manual corrections for staples the text rules misread
FIX = {'Pushups':['bodyweight'],'Pushups (Close and Wide Hand Positions)':['bodyweight'],'Push-Up Wide':['bodyweight'],'Push-Ups - Close Triceps Position':['bodyweight'],
 'Bodyweight Squat':['bodyweight'],'Bodyweight Walking Lunge':['bodyweight'],'Crunches':['bodyweight'],'Plank':['bodyweight'],'Sit-Up':['bodyweight'],
 'Single Leg Glute Bridge':['bodyweight'],'Butt Lift (Bridge)':['bodyweight'],'Freehand Jump Squat':['bodyweight'],'Reverse Crunch':['bodyweight'],'Side Bridge':['bodyweight'],
 'Inverted Row':['barbell'],'Pullups':['pullupbar'],'Chin-Up':['pullupbar'],'Bench Dips':['bench'],'Parallel Bar Dip':['extra'],'Dips - Chest Version':['extra'],'Dips - Triceps Version':['extra'],
 'Hanging Leg Raise':['pullupbar'],'Hanging Pike':['pullupbar'],'Air Bike':['bodyweight'],'Russian Twist':['bodyweight'],'Mountain Climbers':['bodyweight'],'Handstand Push-Ups':['bodyweight'],'Knee Tuck Jump':['bodyweight'],'Isometric Wipers':['bodyweight'],'Leg Press':['machine'],'Seated Calf Raise':['machine']}
NAMES = {'Pushups':'Push-Up','Pullups':'Pull-Up','Butterfly':'Pec Deck Fly (Butterfly)'}

out = []
for e in data:
    if not e.get('images') or not e.get('primaryMuscles'): continue
    out.append(dict(id=re.sub('[^a-z0-9]+','-',e['id'].lower()).strip('-'), name=NAMES.get(e['name'],e['name']), m=e['primaryMuscles'], s=e['secondaryMuscles'],
        g=groups(e), eq=e.get('equipment') or 'body only', need=FIX.get(e['name']) or needs(e), lv={'expert':'advanced'}.get(e['level'],e['level']),
        cat=e['category'], mech='isolation' if has(r'\bfly|flye|crossover|butterfly|lateral raise|side lateral|leg extension|leg curl', e['name']) else e.get('mechanic') or '', force=e.get('force') or '', steps=e['instructions'], _img=e['images']))
out.sort(key=lambda x:(x['m'][0], x['cat']!='strength', x['name']))
assert len({x['id'] for x in out}) == len(out)
per = COLS*ROWS
for s in range((len(out)+per-1)//per):
    sheet = Image.new('RGB', (W*2*COLS, H*ROWS), 'white')
    for i, x in enumerate(out[s*per:(s+1)*per]):
        c, r = i % COLS, i // COLS
        imgs = x.pop('_img'); x['i'] = [s, c, r]
        for k in (0,1):
            im = Image.open(os.path.join(SRC,'exercises',imgs[min(k,len(imgs)-1)])).convert('RGB')
            im.thumbnail((W,H), Image.LANCZOS)
            sheet.paste(im, ((c*2+k)*W+(W-im.width)//2, r*H+(H-im.height)//2))
    sheet.save(f'{OUT}/img/s{s:02d}.webp', quality=62, method=5)
json.dump(out, open(f'{OUT}/data/exercises.json','w'), separators=(',',':'))
Image.open(os.path.join(SRC,'exercises/Barbell_Squat/0.jpg')).save(f'{OUT}/img/hero.webp', quality=80)
print(len(out))
