from pathlib import Path
import json, math, zipfile, hashlib, random
from collections import deque
from PIL import Image, ImageDraw, ImageFont, ImageColor
root=Path.cwd()/'docs'/'tasarim'/'nexa-lab-v1'
out=root/'renders'; out.mkdir(parents=True,exist_ok=True)
L=dict(grid=dict(w=64,d=47,tile=[64,32]),rooms=[],furniture=[],seats=[],desks=[],signs=[],actors=[],animations=[])
def room(id,name,x,y,w,d,c,door=None):
    global R,X,Y
    X,Y=x,y
    R=dict(id=id,name=name,rect=[x,y,x+w,y+d],color=c,walls='glass',wallHeight=54,doors=[dict(side='bottom', **{'from':x+(door if door!=None else w-2.5),'to':x+(door if door!=None else w-2.5)+2})])
    L['rooms'].append(R)
def prop(t,x,y,w,d,h,seasonal=False,anim=None,**extra):
    f=dict(id=f"{R['id']}-{len(L['furniture'])}",type=t,room=R['id'],x=round(X+x,2),y=round(Y+y,2),w=w,d=d,h=h,rotation=0,seasonal=seasonal,**extra);L['furniture'].append(f)
    if anim:L['animations'].append(dict(target=f['id'],layer=anim))
    return f
def seat(x,y,kind='meeting',owner=None,facing='-y',t='chair'):
    f=prop(t,x-.28,y-.28,.56,.56,15)
    dx,dy={'-y':(0,.65),'+y':(0,-.65),'+x':(-.65,0),'-x':(.65,0)}[facing]
    s=dict(id=f['id']+'-seat',room=R['id'],x=round(X+x,2),y=round(Y+y,2),kind=kind,facing=facing,approach=[round(X+x+dx,2),round(Y+y+dy,2)])
    L['seats'].append(s);return s
def desk(x,y,owner=None):
    f=prop('desk',x,y,1.55,.84,26,anim='ekran-kodu',owner=owner)
    s=seat(x+.77,y+1.26,'desk',owner)
    L['desks'].append(dict(owner=owner,x=f['x'],y=f['y'],room=R['id'],setup='dual',seat=s['id']))
    L['animations'].append(dict(target=f['id'],layer='gece-lambası'))
def table(x,y,n=2,kind='meeting',round_=False,spacing=1.15):
    w=n//2*spacing
    prop('round_table' if round_ else 'meeting_table',x,y,w,1.1,24)
    for i in range(n//2):
        for sy,face in [(y-.5,'+y'),(y+1.6,'-y')]:seat(x+(i+.5)*spacing,sy,kind,facing=face)
def sofa(x,y,w=2.5):
    f=prop('sofa',x,y,w,1,19)
    for i in [.25,.75]:
        sx=round(X+x+w*i,2)
        L['seats'].append(dict(id=f['id']+str(i),room=R['id'],x=sx,y=Y+y+.68,facing='+y',kind='lounge',approach=[sx,Y+y+1.5]))
def sign(t,x,y,wall='back',season=False):
    L['signs'].append(dict(text=t,room=R['id'],wall=wall,x=X+x,y=Y+y,**{'from':X+x-1.75,'to':X+x+1.75},color=R['color'],seasonal=season))
for i,owner in enumerate(['mehmet','emirhan','anonim-1','anonim-2','anonim-3','anonim-4']):
    room('ozel-'+str(i+1),'Özel oda '+str(i+1),i*8,0,7.75,8,'#e5a67c')
    desk(.55,.8,owner);desk(4.55,.8,['atlas','nova',None,None,None,None][i])
    table(1.2,4.9,round_=True); sofa(4.1,4.15);prop('bookcase',.45,.1,2.7,.45,42)
    if i==2:sign('BURSİYERLER',3.8,0)
room('cafe','Kafe & bar',48,0,15,8,'#faac77')
for t,x,w in [('fridge',.6,1.3),('coffee_machine',3,2.4),('pastry_case',6.2,2.55),('bar',10.2,3.3)]:prop(t,x,.65,w,1,45 if t=='fridge' else 33)
prop('bar',5,3,4,1.1,28)
for x in (1.4,10.6):table(x,4.6,2,'coffee',True,1.65)
sign('KAFE & BAR',7,0);sign('SICAK ÇİKOLATA',12,0,'back',True)
for i,(id,name) in enumerate([('gorkem','Görkem'),('yaver','Yaver')]):
    room(id,name,i*7.8,10.5,7.8,8,'#edc57f',2.8)
    desk(1,.9,id);sofa(3.9,3.3);prop('plant',.6,5,.75,.75,30)
    R['doors'].append(dict(side='right' if i==0 else 'left',**{'from':15.8,'to':17.8}))
room('uzman','Uzman ajanlar',17.8,10.5,14,8,'#a99be1')
for i,o in enumerate('scholar chrono coach mentor venture metrics creator buddy'.split()):desk(.8+2.6*(i%4),.65+3.4*(i//4),o)
for j in range(3):L['actors'].append(dict(kind='standup',room='uzman',x=X+12.3,y=Y+2+j))
room('fellow','Fellowship & genel ofis',32,10.5,24,8,'#87bebc')
owners='gozde tuana kutay mustafa forge kernel patch socket pixel palette ledger signal docker sentinel'.split()+[None]*6
for i,o in enumerate(owners):desk(.65+2*(i%10),.55+3.35*(i//10),o)
table(21,3.5,round_=True)
room('staj','Stajyer odası',56.25,10.5,7.5,8,'#68c8ab')
desk(.6,.6,'kaan');desk(3.8,.6,'sedat');table(1,4.9,4);prop('whiteboard',.2,.1,4,.12,57)
room('kedi','Şömine & Tarçın',0,21,8.6,8,'#eb9a73')
for a in [('fireplace',.65,.55,2.6,.85,47),('cat_bed',1,2.1,1.7,1,8),('cat_tree',5.55,.8,1.2,1,47),('bowls',4.5,2.9,1,.5,4),('yarn',3.3,3,.45,.45,7),('tea_table',2,5.7,1.5,.8,17)]:prop(*a,anim='alev' if a[0]=='fireplace' else None)
sofa(.65,3.85);L['actors']+=[dict(id='tarcin',type='orange_tabby',x=1.9,y=23.55,seasonalAccessory='Noel Baba şapkası',destinations=['cat_bed','cat_tree','cafe','lounge','desks']),dict(id='piril',type='robot_vacuum',x=46,y=20,destinations=['corridors','cafe'])]
room('toplanti','Toplantı odası',9,21,8.8,8,'#d3ad78');table(1.25,3.1,8)
room('board','Yönetim kurulu',18,21,10.8,8,'#9c9de3');table(1.5,3.1,10,spacing=1.35);prop('whiteboard',2,.3,4,.2,60)
room('war','Operasyon',29,21,8.8,8,'#72b6c9');prop('ops_screen',.6,.45,6,.3,54);table(1.5,3.6,6)
room('lab','Araştırma laboratuvarı',38,21,13,8,'#70bcca')
for i,o in enumerate('tensor gradient sigma quark neuron'.split()):desk(.6+2.2*i,3.4,o)
for i in range(5):prop('server',.6+1.55*i,.55,1.1,.74,51)
room('studyo','İçerik stüdyosu',51.25,21,12.4,8,'#c68daf')
for i,o in enumerate('echo caption reel frame'.split()):desk(.8+2.55*i,2,o)
room('kitap','Kütüphane',0,31.5,11,12,'#be9bce')
for i in range(3):prop('bookcase',.65+i*3,.6,2.5,.55,53)
table(2,4.6,6);sofa(1.3,8);prop('plant',8,7.5,.85,.85,34)
room('oyun','Oyun alanı',11.3,31.5,16.2,12,'#73bcb4')
prop('pingpong',1,3.2,4,2.2,24,anim='top');prop('foosball',7,3.6,2,1.2,28)
for i in range(3):prop('arcade',8.6+i*1.6,.7,1,1,43,anim='arcade-ekranı')
prop('aquarium',.8,.6,3,.9,36,anim='balıklar');prop('tv',1,7.2,2.5,.4,43)
for i in range(3):seat(1.6+i*1.1,9.2,'play',t='pouf')
room('lounge','Lounge',27.8,31.5,12,12,'#d49e91')
sofa(1,2,4);sofa(1,6,4);f=L['furniture'][-1];f['rotation']=180
for s in L['seats'][-2:]:s.update(y=Y+6.32,facing='-y',approach=[s['x'],Y+5.5])
prop('tea_table',2,4.2,1.8,.65,17);prop('bar_cart',8,2,1.8,.8,23);prop('plant',8,7,.85,.85,43)
room('spor','Spor salonu',40,31.5,11,12,'#84adce')
for i in range(3):prop('treadmill',.8+i*2.6,2,1.55,2.7,24,anim='koşu-bandı')
prop('weights',1,7,4,1,25)
room('avlu','Kış bahçesi',51.25,31.5,12.4,12,'#93b887')
for x,y in [(1,1),(8,2),(2,7)]:prop('plant',x,y,1,1,49)
prop('tree',4,3.8,1.6,1.6,85,True,'yılbaşı-ışıkları');sofa(6.5,7)
sign('MUTLU YILLAR · 2027',5,3.6,'stand',True)
L['paths']=[dict(type='gold',points=[[3.8,16.8],[11.6,16.8]])]
L['seasonalDecor']=['duvar ışıkları','çelenkler','şömine çorapları','pencere karı ve buz']
# Insert a full-width passage through each band without squeezing the furniture.
L['grid']['w']=67
for r in L['rooms']:
    x,y,_,_=r['rect']
    if x < {0:32,10.5:32,21:29,31.5:27.8}[y]:continue
    r['rect'][0]+=3;r['rect'][2]+=3
    for d in r['doors']:
        if d['side']=='bottom':d['from']+=3;d['to']+=3
    for group in ('seats','furniture','desks','signs','actors'):
        for f in L[group]:
            if f.get('room')==r['id']:
                f['x']+=3
                if 'approach' in f:f['approach'][0]+=3
                if 'wall' in f:f['from']+=3;f['to']+=3
def walls(r):
    a,b,c,d=r['rect']
    for side,v,lo,hi in [('top',b,a,c),('bottom',d,a,c),('left',a,b,d),('right',c,b,d)]:
        for door in sorted([k for k in r['doors'] if k['side']==side],key=lambda k:k['from'])+[{'from':hi,'to':hi}]:
            if door['from']>lo:
                yield (lo,v,door['from'],v) if side in ('top','bottom') else (v,lo,v,door['from'])
            lo=door['to']
def routes():
    q=8;w=L['grid']['w']*q;h=47*q
    grid=Image.new('1',(w,h),1);g=ImageDraw.Draw(grid)
    def block(x,y,X,Y,margin):
        g.rectangle((math.ceil((x-margin)*q),math.ceil((y-margin)*q),math.floor((X+margin)*q),math.floor((Y+margin)*q)),fill=0)
    for r in L['rooms']:
        for v in walls(r):block(*v,.18)
    for f in L['furniture']:block(f['x'],f['y'],f['x']+f['w'],f['y']+f['d'],.12)
    pix=grid.load();start=(4*q,9*q);todo=deque([start]);pix[start]=0;seen={start}
    while todo:
        x,y=todo.popleft()
        for a,b in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=a<w and 0<=b<h and pix[a,b]:seen.add((a,b));pix[a,b]=0;todo.append((a,b))
    for s in L['seats']:
        assert tuple(round(v*q) for v in s['approach']) in seen,s
routes()
FON='C:/Windows/Fonts/'
def font(n,b=False):return ImageFont.truetype(FON+('segoeuib.ttf' if b else 'segoeui.ttf'),n)
def mix(a,b,t):
    a=ImageColor.getrgb(a);b=ImageColor.getrgb(b);return '#%02x%02x%02x'%tuple(round(i*(1-t)+j*t) for i,j in zip(a,b))
def render(mode):
    night=mode!='gunduz'; snow=mode=='yilbasi'
    im=Image.new('RGB',(3780,2120),'#111627' if night else '#20263b');g=ImageDraw.Draw(im)
    def p(x,y,z=0):return (int(1580+32*(x-y)),int(210+16*(x+y)-z))
    def poly(pts,c,edge=None):g.polygon([p(*v) for v in pts],fill=c,outline=edge)
    def ln(a,b,c,width=1):g.line((p(*a),p(*b)),fill=c,width=width)
    def top(x,y,w,d,z,c):poly([(x,y,z),(x+w,y,z),(x+w,y+d,z),(x,y+d,z)],c)
    def box(x,y,w,d,h,c,z=0):
        poly([(x+w,y,z),(x+w,y+d,z),(x+w,y+d,z+h),(x+w,y,z+h)],mix(c,'#11182b',.45))
        poly([(x,y+d,z),(x+w,y+d,z),(x+w,y+d,z+h),(x,y+d,z+h)],mix(c,'#1a152d',.26))
        top(x,y,w,d,z+h,c)
    def dot(x,y,z,rx,ry,c):a,b=p(x,y,z);g.ellipse((a-rx,b-ry,a+rx,b+ry),fill=c)
    def txt(x,y,z,t,n,c):g.text(p(x,y,z),t,font=font(n,True),anchor='ms',fill=c,stroke_width=2,stroke_fill='#282538')
    box(0,0,67,47,9,'#49516d',-9)
    for x in range(68):ln((x,0),(x,47),'#40465e')
    for y in range(48):ln((0,y),(67,y),'#40465e')
    for r in L['rooms']:
        a,b,c,d=r['rect'];col=r['color']
        top(a,b,c-a,d-b,0,mix('#28263f',col,.19 if night else .34))
        for j in range(math.ceil(b+1),math.ceil(d)):ln((a,j),(c,j),mix('#302d43',col,.24))
        top(a+.16,b+.16,c-a-.32,.06,0,col)
    top(3.8,16.5,7.8,.6,1,'#bf9861')
    for f in L['furniture']:
        x,y=f['x'],f['y']
        if f['type'] in ('tea_table','cat_bed','meeting_table'):
            col='#ac8679' if f['type']!='meeting_table' else '#706883'
            top(x-.55,y-.65,f['w']+1.1,f['d']+1.3,0,mix(col,'#363449',.46))
            for edge in (-.51,f['w']+.46):top(x+edge,y-.61,.045,f['d']+1.22,0,col)
        if night and f['type'] in ('desk','fireplace'):
            a,b=p(x+f['w']/2,y+f['d']/2)
            rad=65 if f['type']=='fireplace' else 29
            glow=ImageDraw.Draw(im,'RGBA')
            for j in range(8,0,-1):
                rx=rad*j/8;glow.ellipse((a-rx,b-rx*.5,a+rx,b+rx*.5),fill=(255,182,105,8))
    box(0,0,.09,47,87,'#49465e');box(0,0,67,.09,104,'#454562')
    for i in range(67):
        x=i+.15;w=.78
        poly([(x,0,43),(x+w,0,43),(x+w,0,92),(x,0,92)],'#27304b' if night else '#adcbd9')
        for k in range(4):
            ht=13+((i*19+k*31)%23)
            box(x+k*.18,0,.16,.02,ht,'#454e69' if night else '#829bad',43)
            if night:dot(x+k*.18+.08,.02,ht+35,1,2,'#ffd596')
        ln((x,0,42),(x+w,0,42),'#e8f5f1' if snow else '#8e849d',3)
        if snow:
            for j in range(4):dot(x+j*.19,0,89-j%3*2,2,3,'#d8f1f4')
    if snow:
        for i in range(145):
            a=(i*.46,0,102-5*abs(math.sin(i*.5)));dot(*a,3,3,['#ff9b94','#f9dd91','#8de6bc'][i%3])
        for i in range(100):dot(0,i*.46,83-4*abs(math.sin(i*.5)),2,2,['#ff9b94','#f9dd91','#8de6bc'][i%3])
        for i in range(4,67,8):
            dot(i,.1,74,9,10,'#52866e');dot(i,.1,74,5,6,'#38405b');dot(i,.1,65,3,3,'#ed7b78')
    def drawf(f):
        x,y,w,d,h=[f[k] for k in ('x','y','w','d','h')];t=f['type'];cx=x+w/2;cy=y+d/2
        wood='#ba907a' if night else '#d2ad8e';metal='#75849b';mint='#a2d1ca';dark='#31374c'
        if t in ('desk','meeting_table','round_table','tea_table','pingpong','foosball'):
            for u in (.12,.84):
                for v in (.12,.84):box(x+w*u,y+d*v,.08,.08,h-4,dark)
            if t=='round_table':
                dot(cx,cy,h-3,int(w*21),int(w*10),'#866a63');dot(cx,cy,h,int(w*21),int(w*10),wood)
            else:box(x,y,w,d,4,'#508b8c' if t in ('pingpong','foosball') else wood,h-4)
            if t=='desk':
                for j in (0,1):
                    xx=x+.13+j*.61;box(xx,y+.17,.54,.07,12,'#303648',h+3);box(xx+.04,y+.245,.46,.012,8,'#609998',h+5)
                    for k in (0,1):ln((xx+.08,y+.26,h+7+k*3),(xx+.25+k*.08,y+.26,h+7+k*3),'#b6e0cb')
                top(x+.38,y+.48,.69,.19,h+1,'#434458');dot(x+w-.16,y+.4,h+4,3,3,'#ffdc98')
                if night:dot(x+w-.16,y+.4,h+9,5,3,'#ffdc98')
            elif t=='pingpong':
                box(cx,y,.04,d,8,'#dbeae3',h);dot(cx+.45,cy,h+11,3,3,'#fff1c3')
            elif t=='foosball':
                for j in range(4):box(x+.25+j*.45,y-.1,.04,d+.2,3,metal,h+2);dot(x+.25+j*.45,cy,h+5,3,4,'#f08977' if j%2 else mint)
            elif t=='tea_table':
                dot(cx,cy,h+4,5,4,'#eee1d1');dot(cx,cy,h+5,3,2,'#744e46');dot(cx+.4,cy,h+2,5,3,'#d79962')
            else:top(cx-.15,cy-.13,.31,.25,h+1,'#d6c7ab')
        elif t in ('chair','pouf','sofa'):
            color='#9c7786' if t=='sofa' else '#78889b'
            box(x,y,w,d,8,color,5);box(x,y+(d-.14 if f.get('rotation')==180 else 0),w,.14,h-2,color,9)
            if t=='sofa':
                for j in (0,w-.14):box(x+j,y,.14,d,12,color,8)
                for j in (0,1):box(x+.22+j*w*.44,y+.2,w*.39,.5,4,'#cd9a87',13)
        elif t in ('plant','tree'):
            box(cx-.25,cy-.25,.5,.5,13,'#b78270')
            for j in range(5):
                a,b=p(cx,cy,12+j*h*.14);rad=int((5-j)*3.5)
                g.polygon([(a-rad,b+4),(a-3,b-10),(a,b-17),(a+rad,b+3)],fill=['#49716d','#50867a','#649786','#71a28b','#81b696'][j])
                if t=='tree':g.ellipse((a+3,b,a+7,b+4),fill='#ffc985')
        elif t=='bookcase':
            box(x,y,w,d,h,'#705958')
            for j in range(3):
                for k in range(int(w*7)):
                    xx=x+.08+k*.14;box(xx,y+d,.10,.05,8+k%4,['#d59a82',mint,'#c3b0ce','#d8b77e'][k%4],4+j*(h/3))
        elif t=='cat_bed':
            dot(cx,cy,6,25,12,'#b78072');dot(cx,cy,8,21,9,'#e4b99b')
            a,b=p(cx,cy,11);g.ellipse((a-14,b-6,a+9,b+4),fill='#d68b48');g.ellipse((a+2,b-11,a+14,b+1),fill='#eea65e')
            for k in (0,1):g.polygon([(a+3+7*k,b-7),(a+3+7*k,b-15),(a+8+7*k,b-8)],fill='#de9752')
            for k in range(3):g.arc((a-12+k*4,b-6,a-5+k*4,b+2),270,90,fill='#966039',width=2)
            if snow:g.polygon([(a,b-10),(a+8,b-23),(a+16,b-10)],fill='#d76060');g.ellipse((a+6,b-25,a+11,b-20),fill='white')
        elif t=='cat_tree':
            box(cx,cy,.18,.18,h,'#c4a582')
            for j in (0,1,2):box(x+j*.19,y,w*.75,d*.75,4,'#d5b49a',j*h*.45)
        elif t in ('bowls','yarn'):
            dot(cx,cy,4,6,4,'#d5a38c')
            if t=='bowls':dot(cx+.43,cy,4,6,4,'#99c4d2')
        elif t=='fireplace':
            box(x,y,w,d,h,'#a57d74');box(x+.33,y+d,w-.66,.03,h*.66,'#493b48')
            for k in range(7):dot(x+.54+k*.22,y+d+.03,12+k%3*3,4,7,'#ffac60')
            box(x-.06,y,w+.12,d+.12,4,wood,h)
            if snow:
                for k in range(3):dot(x+.5+k*.6,y+d,h-7,4,7,'#d76466')
        elif t=='treadmill':
            box(x,y,w,d,8,metal);box(x+.18,y+.22,w-.36,d-.44,2,dark,8);box(x+.12,y,w-.24,.12,h,metal,6);box(x+.16,y,w-.32,.18,8,dark,h+3)
        elif t=='weights':
            for j in range(5):
                xx=x+j*.69;box(xx,y,.6,.13,4,metal,15)
                for k in (0,.45):box(xx+k,y-.13,.14,.4,12,dark,10)
        else:
            base={'server':dark,'whiteboard':'#dde2d8','ops_screen':dark,'tv':dark,'aquarium':'#68abae','fridge':'#9bb0b2','pastry_case':'#a4c8c3','arcade':'#827491','bar':wood,'coffee_machine':metal,'bar_cart':wood}.get(t,metal)
            box(x,y,w,d,h,base)
            if t=='server':
                for j in range(6):box(x+.08,y+d,w-.16,.04,4,'#505d71',3+j*7);dot(x+.2,y+d+.05,5+j*7,2,1,mint)
            elif t in ('ops_screen','tv','arcade','whiteboard'):
                box(x+.08,y+d,w-.16,.02,h*.48,'#c6dbd2' if t=='whiteboard' else '#4a647d',h*.43)
                for j in range(5):ln((x+.2+j*w*.12,y+d+.04,h*.52+j%3*3),(x+.2+(j+1)*w*.12,y+d+.04,h*.6+j%2*3),'#72ac9d' if t=='whiteboard' else '#9ad8c4',2)
            elif t=='aquarium':
                for j in range(6):dot(x+.25+j*.43,y+d,h*.45+j%2*6,4,2,'#efbd82')
            elif t in ('pastry_case','coffee_machine','bar','bar_cart'):
                for j in range(3):dot(x+w*(j+1)/4,cy,h+2,5,4,'#e1b491' if t=='pastry_case' else '#efe2ce')
            elif t=='fridge':ln((x+w*.1,y+d,h*.65),(x+w*.9,y+d,h*.65),'#5e7382')
    queue=[]
    for f in L['furniture']:
        if not f['seasonal'] or snow:queue.append((f['x']+f['y']+.5*(f['w']+f['d']),lambda f=f:drawf(f)))
    def person(x,y,i,sitting):
        a,b=p(x,y,7 if sitting else 0)
        coat=['#c68068','#5f9a97','#9386b4','#c99e67','#7795ae','#91a47c'][i%6]
        skin=['#e5b496','#ce9678','#b87e60','#f1c9aa'][i%4]
        hair=['#49372f','#302f39','#765649','#a87950'][i%4]
        for side in (-1,1):
            dx=side*4
            g.line((a+dx,b-13,a+dx+(3 if sitting else 0),b-2),fill='#394357',width=5)
            g.line((a+dx,b-1,a+dx+3,b),fill='#242b3b',width=4)
        g.rounded_rectangle((a-7,b-26,a+7,b-12),3,fill=coat)
        g.line((a-6,b-22,a-10,b-15,a-6,b-13),fill=coat,width=4)
        g.ellipse((a-6,b-38,a+5,b-25),fill=skin)
        g.pieslice((a-7,b-40,a+6,b-26),175,360,fill=hair)
        if i%3==0:g.ellipse((a-8,b-34,a-3,b-28),fill=hair)
    seats={s['id']:s for s in L['seats']}
    for i,desk_info in enumerate(L['desks']):
        if desk_info['owner'] is None:continue
        s=seats[desk_info['seat']]
        x,y=s['x'],s['y']
        standing=i in (14,15,17)
        if standing:
            spot=L['actors'][[14,15,17].index(i)]
            x,y=spot['x'],spot['y']
        queue.append((x+y+.09,lambda x=x,y=y,i=i,sitting=not standing:person(x,y,i,sitting)))
    for r in L['rooms']:
        for x,y,X1,Y1 in walls(r):
            if x==X1==0 or y==Y1==0:continue
            steps=math.ceil(max(X1-x,Y1-y))
            for i in range(steps):
                a=x+(X1-x)*i/steps;b=y+(Y1-y)*i/steps;c=x+(X1-x)*(i+1)/steps;d=y+(Y1-y)*(i+1)/steps
                def glass(a=a,b=b,c=c,d=d,col=r['color']):
                    ln((a,b,54),(c,d,54),mix(col,'#454a66',.5));ln((a,b),(c,d),mix(col,'#303149',.4),2)
                    if int(a+b)%2==0:ln((a,b),(a,b,54),'#647183')
                queue.append(((a+b+c+d)*.5,glass))
    for _,fn in sorted(queue,key=lambda kv:kv[0]):fn()
    a,b=p(46,20);g.ellipse((a-9,b-5,a+9,b+5),fill='#b1bfc5',outline='#5b6272',width=2);g.ellipse((a+1,b-3,a+4,b),fill='#79e2b4')
    for s in L['signs']:
        if not s['seasonal'] or snow:txt(s['x'],s['y'],100 if s['wall']=='back' else 90,s['text'],13,s['color'])
    for r in L['rooms']:
        a,b,c,d=r['rect']
        if not r['id'].startswith('ozel'):txt((a+c)/2,d-.15,0,r['name'],15,'#f1e8df')
    return im,p
titles={'gunduz':'Gündüz','gece':'Gece','yilbasi':'Yılbaşı'}
for mode,name in titles.items():
    im,p=render(mode)
    g=ImageDraw.Draw(im);g.text((82,60),'NEXA LAB',font=font(68,True),fill='#f4eadc');g.text((85,152),f'İzometrik ofis   /   {name}',font=font(30),fill='#d0b995')
    im.save(out/(mode+'.png'))
    if mode=='gunduz':
        for r in L['rooms']:
            x,y,X,Y=r['rect'];pts=[p(a,b,h) for a in (x,X) for b in (y,Y) for h in (0,110)]
            crop=im.crop((min(a for a,b in pts)-14,min(b for a,b in pts)-12,max(a for a,b in pts)+14,max(b for a,b in pts)+16))
            crop.save(out/(r['id']+'.png'))
(root/'layout.json').write_text(json.dumps(L,ensure_ascii=False,indent=2),encoding='utf8')
(root/'palette.md').write_text('# NEXA LAB renk paleti\n\nGece zemini #111627, gündüz çevresi #20263B, dış duvar #454562, koridor #49516D. Ahşap #D2AD8E, lamba #FFDC98, kurucu bağlantısı #BF9861. Cam kenarlarında oda vurgusunun soluk tonu kullanılır.\n\n'+'\n'.join('- '+r['name']+' — '+r['color'] for r in L['rooms']),encoding='utf8')
(root/'notlar.md').write_text('''# NEXA LAB · Yerleşim önerisi 01

Arka duvar boyunca altı özel oda ve kafe gün ışığı alır. Özel odalar haritada isim taşımaz. Mehmet ve Emirhan bursiyerdir. Atlas ve Nova kendi masalarındadır. Dört anonim ajan ayrı özel odalara yerleşir. Bu odalardaki ikinci masalar olası asistanlar için ayrılmıştır.

İkinci sırada Görkem ve Yaver yan kapılarla birbirine açılır. Altın şerit bu geçişi gösterir. Yaver’den uzmanların standup alanına ve ortak çalışma odasına kısa bir yürüyüş vardır. Fellowship odasında altı boş masa bulunur. Mevcut araştırma ve içerik ajanlarının çalışma alanları laboratuvar ve stüdyodadır.

Üçüncü sırada şömine, sekiz kişilik toplantı, on kişilik yönetim kurulu, operasyon, laboratuvar ve stüdyo vardır. Cuma görevlendirmeleri ve pazar sunumları yönetim kurulunda yapılır. Ön sırada kütüphane, oyun, lounge, spor ve kış bahçesi bulunur. Ortak dolaşım sıralar arasındaki geniş koridorlardan geçer. Bitişik oda sınırlarında kalan ince derzler dolaşım alanı değildir.

## Uygulama

Izgara 67 × 47, elmas 64 × 32 px. Mobilya x/y değeri ayak izinin arka köşesi, w/d karo, h piksel. Katmanları x+y derinliğine göre sırala. Sandalye yaklaşımı seats.approach ile belirtilir. Sofa üzerindeki iki yer tek mobilyaya aittir. rooms.doors aralıkları mutlak karo koordinatlarıdır. Dış duvarlar yalnız x=0 ve y=0 üzerinde yükselir. Diğer oda kenarları 54 px camdır. Ortak sınırdaki camı bir kez çiz. Sahne boyutu ve kamera sınırları yeni kat ölçülerinden türetilmelidir.

## Hareket ve ışık

PNG’ler durağan tasarım görselleridir. animations kayıtları hareketli alt parçaların mobilya kimliğini verir. Masa ekranlarında kod, akvaryumda balıklar, şöminede alev, masada tenis topu, koşu bantlarında kayış, arcade ekranlarında döngü ve masa lambalarında gece ışığı ayrı çizilir. İstanbul saatine bağlı gündüz/gece geçişi ve pencere hava durumu mevcut çalışma zamanında bağlanır. Pırıl koridor ve kafede, Tarçın yatak, ağaç, lounge, kafe ve masalar arasında dolaşır. Yılbaşında duvar ışıkları, çelenkler, kar, buz, şömine çorapları, sıcak çikolata tabelası, ağaç ve Tarçın’ın şapkası görünür.

## Kontrol

Tüm oturma yaklaşım noktaları aynı koridordan 1/8 karo çözünürlükte dört yönlü taşma testiyle erişildi. Camlar ile mobilya ayak izlerine sırasıyla 0,18 ve 0,12 karo pay eklendi. Yılbaşı eşyaları da engel sayıldı. Canlı kampüs üreteci ayrı bir aktarım gerektirir. Bu kontrol canlı motorun rota ve build testlerinin yerini tutmaz.
''',encoding='utf8')
zpath=root.with_suffix('.zip')
with zipfile.ZipFile(zpath,'w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(root.rglob('*')):
        if f.is_file():z.write(f,f.relative_to(root))
with zipfile.ZipFile(zpath) as z:assert z.testzip() is None
print(len(L['rooms']),len(L['seats']),len(L['desks']),zpath)
