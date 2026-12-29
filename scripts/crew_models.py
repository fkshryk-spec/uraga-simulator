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
silver=0xd0d9c6;gold=0xfab52b;orange=0xff6926
dark=0x2c2424;skin=0xbf825c;rim=0xa6664b
# The face has a tapered jaw, recessed eye sockets and nose bridge.
for role,hat,suit,cloth,vest in [('Deck',0xf2f1df,0x28759c,0x1e5478,0xfe5a1f),('Quay',0xffbd27,0xd5571c,0xa9411c,0xff9022)]:
    profile(skin,[(.035,.036,.031,0,.05),(.052,.057,.061,0,.035),(.081,.068,.08,0,.019),(.113,.077,.088,0,.011),(.136,.079,.086,0,.007),(.164,.081,.087,0,.01),(.214,.084,.091,0,.005),(.246,.059,.058)],n=24)
    profile(dark,[(.053,.027,.018,0,-.046),(.073,.061,.045,0,-.043),(.13,.082,.071,0,-.023),(.176,.085,.072,0,-.016),(.21,.063,.058)],n=18)
    for s in (-1,1):
        pill(skin,s*.08,.114,.002,.013,.026,.014)
        pill(rim,s*.089,.113,.004,.005,.014,.007)
        # Recessed cheeks, eyelids, brows and a chin strap behind them.
        pill(0x463332,s*.032,.128,.087,.015,.0035,.004)
        pill(dark,s*.032,.128,.089,.005,.005,.004)
        cable(dark,[(s*.015,.144,.094),(s*.033,.148,.091),(s*.054,.144,.08)],.0045)
        cable(black,[(s*.085,.181,.033),(s*.076,.111,.037),(s*.063,.068,.043),(s*.039,.036,.048),(0,.033,.048)],.005)
    profile(skin,[(.094,.011,.009),(.102,.015,.014,0,.008),(.11,.012,.01,0,.01),(.143,.008,.006,0,-.006)],z=.095,n=10)
    cable(0x794335,[(-.019,.078,.094),(0,.077,.099),(.019,.078,.094)],.002)
    profile(black,[(.156,.094,.111),(.164,.101,.117)],n=24)
    profile(hat,[(.161,.109,.126,0,.009),(.163,.111,.128,0,.009),(.169,.111,.128,0,.009),(.174,.101,.116),(.179,.099,.111),(.199,.098,.109),(.228,.092,.102),(.248,.078,.092),(.267,.06,.069),(.277,.03,.042),(.28,.01,.02)],n=24)
    profile(hat,[(.159,.071,.046),(.163,.08,.05),(.169,.075,.048)],z=.102,n=18,power=.53)
    profile(hat,[(.233,.033,.101),(.258,.032,.091),(.274,.032,.067),(.283,.032,.04),(.284,.027,.03)],n=16,power=.57)
    for s in (-1,1):
        cable(hat,[(s*.036,.232,.093),(s*.036,.272,.049),(s*.036,.283,0),(s*.036,.271,-.058),(s*.036,.231,-.093)],.0045)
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
    profile(black,[(.277,.196,.17),(.31,.199,.17)],n=20,power=.61)
    panel(slate,0,.294,.177,.074,.042,.02)
    panel(black,0,.294,.187,.047,.024,.018)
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
    finish(role+'Sleeve')
    profile(suit,[(.003,.046,.045),(.051,.052,.051),(.07,.061,.059),(.083,.051,.054),(.105,.061,.061),(.151,.064,.06),(.198,.069,.067),(.22,.075,.074),(.244,.066,.067),(.258,.073,.072),(.283,.063,.065),(.31,.047,.046),(.33,.023,.021)],warp=folds)
    profile(silver,[(.124,.064,.064),(.156,.069,.067)])
    profile(cloth,[(-.006,.048,.046),(.042,.055,.054)])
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
for j in range(4):
    x=-.035+.023*j
    cable(glove,[(x,-.011,-.045),(x,-.038,-.029),(x,-.043,.003),(x,-.031,.026),(x,-.014,.029)],.013,8)
cable(0xc1975f,[(-.034,.021,-.025),(-.047,.009,.003),(-.033,.004,.031),(-.01,.004,.035)],.016,8)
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
        cs.append(0x95724c if lay==0 else 0xbda37b if lay==1 else 0xd4c096)
    now=ring(pts,cs)
    if j:join(last,now)
    last=now
finish('Hawser44',False)
profile(0xa08351,[(-.084,.02,.017),(-.072,.042,.027),(.057,.043,.026),(.084,.04,.025)])
for y in [-.058,.043]:
    profile(0x4a4852,[(y,.044,.029),(y+.014,.044,.029)])
finish('Serving')
bpy.ops.export_scene.gltf(filepath=str(out/'mooring.glb'),export_format='GLB',
    export_yup=True,export_texcoords=False,export_normals=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
