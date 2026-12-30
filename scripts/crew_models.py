"""Blender 4.5 LTS. Run with blender -b --factory-startup -P scripts/crew_models.py.
The rig is separated into rigid parts in metres. Positive Z faces the job in glTF.
Dynamic joint orientations and hawser deformation are evaluated in Three.js.
"""
from pathlib import Path
from math import sin,cos,pi,sqrt,copysign
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'assets'/'crew'
out.mkdir(parents=True,exist_ok=True)
v=[];f=[];c=[]
def ring(points,color):
    ids=list(range(len(v),len(v)+len(points)))
    v.extend((x,-z,y) for x,y,z in points)
    c.extend([color]*len(points) if isinstance(color,int) else color)
    return ids
def join(a,b):
    f.extend((a[j-1],a[j],b[j],b[j-1]) for j in range(len(a)))
def profile(color,rows,x=0,z=0,n=16,power=1,warp=None):
    # Each profile row describes height, half-width, half-depth and centre.
    last=None
    for k,row in enumerate(rows):
        y,w,d,*delta=row
        ox=x+(delta[0] if delta else 0)
        oz=z+(delta[1] if len(delta)>1 else 0)
        points=[]
        for j in range(n):
            a=2*pi*j/n
            sx=sin(a);cz=cos(a)
            bend=warp(a,k) if warp else 0
            points.append((ox+w*copysign(abs(sx)**power,sx),y+bend,oz+d*copysign(abs(cz)**power,cz)))
        now=ring(points,color[k] if isinstance(color,list) else color)
        if last is None:f.append(tuple(reversed(now)))
        else:join(last,now)
        last=now
    f.append(tuple(last))
def pill(col,x,y,z,rx,ry,rz,n=10):
    profile(col,[(y+ry*sin(a),rx*cos(a),rz*cos(a)) for a in [-1.47,-.91,-.52,0,.52,.91,1.47]],x,z,n)
def cable(col,pts,r,n=7):
    last=None
    for i,p in enumerate(pts):
        tangent=(Vector(pts[min(len(pts)-1,i+1)])-Vector(pts[max(0,i-1)])).normalized()
        a=tangent.orthogonal().normalized() if not last else (a-tangent*a.dot(tangent)).normalized()
        b=tangent.cross(a)
        now=ring([Vector(p)+r*(a*cos(2*pi*j/n)+b*sin(2*pi*j/n)) for j in range(n)],col)
        if last is None:f.append(tuple(reversed(now)))
        else:join(last,now)
        last=now
    f.append(tuple(last))
def panel(col,x,y,z,w,h,d):
    profile(col,[(y+h*sy,w*.5*k,d*.5*k) for sy,k in [(-.5,.83),(-.44,1),(.44,1),(.5,.83)]],x,z,12,.22)
def finish(name,shade=True):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f);mesh.update()
    mesh.polygons.foreach_set('use_smooth',[True]*len(f))
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    pal={col:tuple(((col>>i)&255)/255 for i in (16,8,0)) for col in set(c)}
    # Mild occlusion at seams and where clothes overlap, baked into vertex colour.
    if shade:
        tree=BVHTree.FromPolygons(v,f)
        rays=[Vector(q).normalized() for q in [(1,0,.5),(-1,0,.5),(0,1,.5),(0,-1,.5),(.61,.7,.9),(-.61,.7,.9),(.61,-.7,.9),(-.61,-.7,.9),(0,0,1)]]
    for i,col in enumerate(c):
        value=1
        if shade:
            origin=mesh.vertices[i].co+mesh.vertices[i].normal*.002
            hits=0;total=0
            for ray in rays:
                if ray.dot(mesh.vertices[i].normal)<-.25:continue
                total+=1
                distance=tree.ray_cast(origin,ray,.12)[3]
                if distance!=None:hits+=1-distance/.12
            value-=.38*hits/max(1,total)
        attr.data[i].color_srgb=tuple(k*value for k in pal[col])+(1,)
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    print(name,len(v),len(f))
    v.clear();c.clear();f.clear()

navy=0x1b354e;royal=0x216088;black=0x17242f;slate=0x384456
sides=(-1,1)
silver=0xd0d9c6;gold=0xfab52b;orange=0xff6926
dark=0x2c2424;skin=0xdb9c71;rim=0xad6950
# A friendly stylised face, readable at a few metres, with a visible chin strap.
for role,hat,suit,cloth,vest in [('Deck',0xf2f1df,0x28759c,0x1e5478,0xfe5a1f),('Quay',0xffbd27,0xd5571c,0xa9411c,0xff9022)]:
    welt=0xcb481c if role=='Deck' else 0xc6551e
    edge=0x558bb2 if role=='Deck' else 0xe9874e
    shell=0xb4c3c2 if role=='Deck' else 0xe59124
    profile(skin,[(.035,.036,.031,0,.05),(.052,.057,.061,0,.035),(.081,.068,.08,0,.019),(.113,.077,.088,0,.011),(.136,.079,.086,0,.007),(.164,.081,.087,0,.01),(.214,.084,.091,0,.005),(.246,.059,.058)],n=24)
    profile(dark,[(.053,.027,.018,0,-.046),(.073,.061,.045,0,-.043),(.13,.082,.071,0,-.023),(.176,.085,.072,0,-.016),(.21,.063,.058)],n=18)
    for s in (-1,1):
        pill(skin,s*.08,.114,.002,.013,.026,.014)
        pill(rim,s*.089,.113,.004,.005,.014,.007)
        # Recessed cheeks, eyelids, brows and a chin strap behind them.
        pill(0x5b3931,s*.032,.125,.087,.013,.016,.006)
        pill(dark,s*.032,.126,.089,.010,.015,.006)
        pill(0xffeade,s*.032-.003,.132,.095,.0034,.0034,.0025,6)
        pill(0xd77e62,s*.046,.103,.085,.013,.007,.003)
        cable(dark,[(s*.015,.144,.094),(s*.033,.148,.091),(s*.054,.144,.08)],.0045)
        cable(black,[(s*.085,.181,.033),(s*.076,.111,.037),(s*.063,.068,.043),(s*.039,.036,.048),(0,.033,.048)],.005)
    profile(skin,[(.094,.011,.009),(.102,.015,.014,0,.008),(.11,.012,.01,0,.01),(.143,.008,.006,0,-.006)],z=.095,n=10)
    cable(0x85402f,[(-.024,.084,.095),(-.012,.078,.099),(0,.076,.1),(.012,.078,.099),(.024,.084,.095)],.0029)
    profile(black,[(.156,.094,.111),(.164,.101,.117)],n=24)
    profile(hat,[(.161,.109,.126,0,.009),(.163,.111,.128,0,.009),(.169,.111,.128,0,.009),(.174,.101,.116),(.179,.099,.111),(.199,.098,.109),(.228,.092,.102),(.248,.078,.092),(.267,.06,.069),(.277,.03,.042),(.28,.01,.02)],n=24)
    profile(hat,[(.159,.071,.046),(.163,.08,.05),(.169,.075,.048)],z=.102,n=18,power=.53)
    # Rolled brim, raised retroreflective arcs and the adjustment strap.
    # Three-quarter views show the thickness at the temples.
    profile([shell,hat],[(.160,.111,.128,0,.009),(.165,.1125,.130,0,.009)],n=24)
    for a,b in ((-.54,.54),(.7,2.1),(-2.1,-.7)):
        lower=ring([(.100*sin(t),.183,.112*cos(t)) for t in [a+(b-a)*j/7 for j in range(8)]],shell)
        upper=ring([(.0998*sin(t),.199,.1105*cos(t)) for t in [a+(b-a)*j/7 for j in range(8)]],silver)
        for j in range(1,8):f.append((lower[j-1],lower[j],upper[j],upper[j-1]))
    panel(slate,0,.152,-.111,.057,.026,.018)
    pill(black,0,.151,-.123,.011,.011,.006,n=6)
    profile(hat,[(.233,.033,.101),(.258,.032,.091),(.274,.032,.067),(.283,.032,.04),(.284,.027,.03)],n=16,power=.57)
    for s in (-1,1):
        cable(hat,[(s*.036,.232,.093),(s*.036,.272,.049),(s*.036,.283,0),(s*.036,.271,-.058),(s*.036,.231,-.093)],.0045)
        panel(slate,s*.096,.163,.021,.013,.026,.027)
        for z in [-.05,-.036,-.022]:
            panel(black,s*(.094+z*.17),.217,z,.003,.009,.009)
    finish(role+'Helmet')
    # Torso pivot at hips, shoulders +0.464 m, collar +0.54 m.
    profile(suit,[(-.022,.15,.11),(.055,.161,.122),(.073,.17,.13),(.087,.158,.122),(.144,.152,.117),(.314,.184,.136),(.45,.206,.126),(.488,.196,.111),(.516,.118,.089),(.524,.077,.078)],power=.77)
    profile(black,[(.029,.168,.126),(.073,.165,.128)],power=.76)
    panel(slate,0,.051,.13,.064,.042,.014)
    profile(skin,[(.48,.064,.059),(.608,.055,.052)],n=14)
    profile(cloth,[(.473,.087,.088),(.512,.092,.089),(.551,.085,.078)],n=14)
    profile(vest,[(.129,.176,.097),(.145,.185,.106),(.358,.199,.112),(.443,.191,.093),(.486,.159,.075)],z=-.041,power=.63)
    for y in [.195,.376]:
        panel(silver,0,y,-.157,.312,.041,.009)
    for s in (-1,1):
        profile(vest,[(.133,.065,.05,s*.088,.093),(.152,.08,.069,s*.092,.097),(.278,.081,.075,s*.098,.095),(.39,.089,.073,s*.106,.091),(.472,.079,.069,s*.117,.069),(.5,.064,.061,s*.129,.043),(.524,.048,.051,s*.134,0),(.531,.04,.034,s*.134,-.012)],power=.7)
        panel(silver,s*.1,.384,.162,.094,.052,.012)
        panel(silver,s*.115,.451,.145,.043,.059,.011)
        panel(cloth,s*.095,.216,.16,.097,.066,.026)
        panel(vest,s*.095,.242,.172,.11,.03,.022)
        panel(black,s*.095,.243,.185,.034,.012,.007)
        cable(black,[(s*.013,.15,.141),(s*.019,.28,.147),(s*.021,.406,.137),(s*.052,.486,.119),(s*.093,.521,.065)],.007)
        # Piped outer edge, pocket seams, transverse belt keeper and tabs.
        cable(welt,[(s*.148,.16,.134),(s*.168,.269,.141),(s*.179,.383,.135),
                    (s*.168,.462,.122),(s*.169,.504,.076),(s*.171,.521,.006)],.0042,5)
        cable(welt,[(s*.047,.197,.172),(s*.047,.179,.172),(s*.14,.179,.172),(s*.14,.204,.172)],.003,5)
        panel(welt,s*.1,.384,.157,.104,.065,.015)
        panel(0xe3e9d7,s*.1,.393,.169,.083,.007,.003)
        panel(0x403d36,s*.111,.294,.158,.022,.059,.015)
        panel(slate,s*.108,.294,.166,.013,.035,.006)
        cable(black,[(s*.043,.118,.126),(s*.044,.154,.149),(s*.062,.163,.156)],.004,5)
    profile(black,[(.277,.196,.17),(.31,.199,.17)],n=20,power=.61)
    panel(slate,0,.294,.177,.074,.042,.02)
    panel(black,0,.294,.187,.047,.024,.018)
    for x in (-.015,.015):panel(0x738181,x,.294,.197,.004,.018,.004)
    panel(gold,-.066,.349,.176,.019,.049,.011)
    panel(slate,.139,.346,.161,.048,.088,.036)
    cable(black,[(.153,.383,.17),(.159,.466,.165)],.004)
    for y in [.333,.346,.359]:panel(black,.139,y,.18,.032,.004,.003)
    finish(role+'Vest')
    # Limbs are anchored at their distal end. Wrinkles follow angled seams.
    def folds(a,j):return sin(j*pi/2)*(.009*sin(2*a+j*.3)+.006*cos(a*3))
    profile(suit,[(-.035,.038,.036),(-.008,.067,.066),(.022,.078,.077),(.042,.07,.065),(.057,.078,.074),(.12,.074,.078),(.187,.08,.085),(.258,.087,.091),(.32,.086,.088),(.36,.072,.074),(.383,.047,.046),(.397,.016,.016)],warp=folds)
    profile(cloth,[(.164,.082,.086),(.227,.087,.092)])
    profile(silver,[(.179,.086,.089),(.213,.089,.093)])
    # Woven edge strips and a shaped upper arm reinforcing patch.
    for s in sides:
        cable(cloth,[(s*.068,.057,.034),(s*.069,.131,.03),(s*.074,.168,.032)],.0034,5)
        cable(edge,[(s*.08,.224,.035),(s*.082,.278,.037),(s*.078,.324,.036),
                    (s*.062,.368,.027)],.0034,5)
    profile([cloth,edge],[(.237,.088,.093),(.244,.089,.094)])
    profile([cloth,suit],[(.071,.079,.075),(.084,.076,.079)],warp=folds)
    finish(role+'Sleeve')
    profile(suit,[(.003,.046,.045),(.051,.052,.051),(.07,.061,.059),(.083,.051,.054),(.105,.061,.061),(.151,.064,.06),(.198,.069,.067),(.22,.075,.074),(.244,.066,.067),(.258,.073,.072),(.283,.063,.065),(.31,.047,.046),(.33,.023,.021)],warp=folds)
    profile(silver,[(.124,.064,.064),(.156,.069,.067)])
    profile(cloth,[(-.006,.048,.046),(.042,.055,.054)])
    for s in sides:
        cable(edge,[(s*.052,.05,.011),(s*.058,.078,.014),(s*.059,.11,.022)],.0032,5)
        cable(cloth,[(s*.063,.16,.024),(s*.067,.206,.029),(s*.066,.24,.017),
                     (s*.064,.265,.019)],.0035,5)
    profile([black,cloth],[(.01,.052,.05),(.023,.054,.053)])
    panel(navy,0,.02,.051,.05,.021,.012)
    finish(role+'Cuff')
# Trouser seams, knee reinforcement, bellows pocket, two reflective strips.
profile(navy,[(-.093,.113,.095),(-.066,.166,.123),(.013,.18,.137),(.08,.155,.113)],power=.78)
finish('TrouserSeat')
profile(navy,[(-.053,.049,.05),(-.021,.075,.089),(.024,.081,.088),(.062,.081,.082),(.091,.088,.083),(.119,.08,.084),(.234,.096,.102),(.355,.101,.118),(.428,.095,.118),(.48,.08,.089),(.512,.037,.045)],warp=folds)
panel(0x254660,.093,.224,.003,.038,.145,.135)
panel(0x294c63,.112,.272,.003,.022,.052,.143)
panel(black,.126,.266,.003,.008,.018,.036)
finish('Thigh')
profile(navy,[(.04,.075,.073),(.078,.084,.083),(.11,.072,.074),(.128,.081,.077),(.161,.074,.075),(.276,.083,.079),(.327,.07,.075),(.346,.074,.078),(.384,.072,.074),(.413,.046,.047)],warp=folds)
profile(silver,[(.151,.085,.084),(.186,.084,.083)])
profile(silver,[(.201,.083,.082),(.212,.084,.083)])
finish('Shin')
profile(0x141d26,[(0,.066,.139),(.01,.07,.147),(.035,.07,.147),(.047,.068,.144)],z=.061,power=.54)
profile(black,[(.038,.066,.141,0,.061),(.07,.065,.139,0,.061),(.095,.063,.13,0,.059),(.111,.057,.103,0,.034),(.134,.058,.08,0,.01),(.169,.057,.076),(.22,.057,.072)],power=.7)
profile(slate,[(.039,.069,.146),(.048,.069,.144)],z=.061,power=.53)
for y in [.115,.132,.149]:
    cable(slate,[(-.028,y,.086),(.028,y,.086)],.005)
finish('Boot')
# Thick work gloves with separate curled fingers, rubber palms and gauntlet.
glove=0xdfb97c
profile(glove,[(-.049,.031,.015),(-.03,.053,.035),(.006,.05,.034),(.057,.041,.031),(.083,.04,.04)],z=-.021,n=12)
profile(0x997145,[(.046,.043,.049),(.061,.045,.051),(.106,.051,.055)],z=-.018,n=12)
# Bound gauntlet edge, leather reinforcement and shallow finger grips.
profile([0x765338,0xc69a61],[(.093,.051,.055),(.104,.052,.056)],z=-.018,n=12)
panel(0x806044,0,.075,.033,.063,.021,.007)
panel(0xceab74,0,.076,.037,.043,.006,.003)
cable(0x997043,[(-.029,.032,-.045),(-.019,.032,-.054),(.019,.032,-.054),(.029,.032,-.045)],.0026,5)
for j in range(4):
    x=-.035+.023*j
    cable(glove,[(x,-.011,-.045),(x,-.038,-.029),(x,-.043,.003),(x,-.031,.026),(x,-.013,.029)],.013,8)
    cable(0x8e6947,[(x,-.044,-.022),(x,-.047,.003),(x,-.036,.026),(x,-.017,.034)],.0108,7)
    cable(0xc99d66,[(x,-.019,-.053),(x,-.033,-.049),(x,-.044,-.034)],.0025,5)
    for y in (-.019,-.027):
        cable(0x654832,[(x-.007,y,.043),(x+.007,y,.043)],.0017,4)
cable(0xc1975f,[(-.034,.021,-.025),(-.047,.009,.003),(-.033,.004,.031),(-.01,.004,.035)],.016,8)
cable(0x936849,[(-.049,.012,.011),(-.035,.009,.036),(-.015,.007,.039)],.012,7)
finish('Glove')
# Axial 44 mm hawser, with radial relief and a dark tracer twisted into the lay.
# Rings are resampled along the animated centreline at runtime.
for j in range(81):
    pts=[];cs=[]
    for i in range(16):
        a=2*pi*i/16
        lay=(i-j)%4
        r=.022 if lay!=0 else .0208
        pts.append((sin(a)*r,j/80,cos(a)*r))
        # Four twisted strands. A subdued second diagonal breaks up the
        # regular highlights without introducing extra rings or radius.
        strand=((i-j)//4)%4
        tone=(0x907352,0xb49b76,0xd7c59e,0xc6af8a)
        if strand==1:tone=(0x846d51,0xa18f70,0xb7ab91,0xb29c79)
        elif (i+j)%6<2:tone=(0x947856,0xbba583,0xdccbaf,0xc9b899)
        cs.append(tone[lay])
    now=ring(pts,cs)
    if j:join(last,now)
    last=now
finish('Hawser44',False)
profile(0xa08351,[(-.084,.02,.017),(-.072,.042,.027),(.057,.043,.026),(.084,.04,.025)])
for y in [-.058,.043]:
    profile(0x4a4852,[(y,.044,.029),(y+.014,.044,.029)])
for i in range(6):
    y=-.038+i*.013
    profile([0x8b7046,0xb59b72],[(y,.043,.0275),(y+.007,.0437,.0275)],n=12)
finish('Serving')
# Vertical warping head, foot plate, brake guards, and remote pedestal.
steel=0x47606a
panel(0x193039,0,.026,0,.635,.052,.67)
panel(0x3a7b7e,0,.074,0,.58,.06,.61)
for i in sides:
    for j in sides:
        profile(0xa7a480,[(.102,.023,.023),(.12,.023,.023)],i*.239,j*.255,6)
profile(steel,[(.089,.255,.255),(.124,.256,.256),(.14,.22,.22),(.22,.22,.22),(.25,.209,.209)],n=20)
profile(0x243945,[(.244,.234,.234),(.277,.239,.239)],n=20)
cable(gold,[(-.207,.115,-.199),(-.26,.23,-.202),(-.248,.338,-.194),(-.184,.338,-.136)],.019)
finish('WinchFoot')
profile(0x2f595d,[(.268,.234,.234),(.295,.234,.234),(.314,.19,.19),(.346,.167,.167),(.506,.167,.167),(.526,.206,.206),(.534,.234,.234),(.57,.234,.234),(.584,.205,.205)],n=24)
profile(0x9fada0,[(.581,.101,.101),(.604,.092,.092)],n=16)
for i in range(4):
    a=pi*i/2
    x,z=.067*sin(a),.067*cos(a)
    profile(0x1c343e,[(.601,.018,.018),(.616,.017,.017)],x,z,6)
for i in range(7):
    a=i*.16
    panel(0xffbd37,.183*sin(a),.584,.183*cos(a),.033,.008,.041)
for i in range(4):
    cable([0xbb9d72,0xb99469][i%2],[(.187*sin(a*.25),.343+.041*(i+a/(8*pi)),.187*cos(a*.25)) for a in [j*8*pi/32 for j in range(33)]],.020,7)
finish('WinchDrum')
profile(0x41575e,[(.01,.129,.129),(.052,.122,.122),(.064,.063,.063),(.83,.043,.043)],n=12)
panel(0x438487,0,.858,0,.225,.102,.179)
panel(0x253742,0,.91,0,.199,.022,.158)
for i,col in zip([-1,1],[0xe24723,0x43c0a3]):
    profile(col,[(.921,.029,.029),(.947,.029,.029)],i*.051,0,9)
finish('WinchControl')
# Shape of a high-visibility flexible messenger pouch, free of rigid weights.
profile(0xe46c25,[(-.079,.015,.015),(-.06,.035,.035),(-.018,.048,.048),(.052,.045,.045),(.079,.011,.011)],n=11)
profile(0xfbde87,[(-.018,.049,.049),(.009,.049,.049)],n=11)
finish('MessengerPouch')
bpy.ops.export_scene.gltf(filepath=str(out/'mooring.glb'),export_format='GLB',
    export_yup=True,export_texcoords=False,export_normals=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
