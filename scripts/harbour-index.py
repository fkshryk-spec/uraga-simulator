"""Offline extraction. Pass the pinned official UpdatedPub150.csv as argv[1]."""
import csv, hashlib, json, math, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
wpi=Path(sys.argv[1])
if hashlib.sha256(wpi.read_bytes()).hexdigest()!='315644f1e77966291633145fd351c2762b37702d115926b9ed074b39e8e21667':
    raise ValueError("Check the WPI edition, columns and each port mapping before updating")
with wpi.open(encoding='utf-8-sig',newline='') as f:
    reader=csv.reader(f)
    header=next(reader)
    records=list(reader)
# Matched manually by name, terminal, and location. Never assign the nearest port by default.
match={"newyork":7640,"losangeles":16080,"longbeach":16070,"neworleans":8860,"seattle":17730,
       "sanfrancisco":16300,"miami":8640,"rotterdam":31140,"hamburg":30780,"antwerp":31250,
       "lehavre":35840,"felixstowe":31560,"genoa":39470,"barcelona":38550,"piraeus":42230,
       "djibouti":47855,"kaohsiung":57920,"keelung":57890,"taichung":57955,"busan":60390,
       "incheon":60320,"ulsan":60400,"miyako":62510,"shenzhen":57857,"qingdao":60140,
       "tianjin":60190,"manila":58370,"cebu":58960,"hcmc":57575,"klang":49930,"jakarta":50970,
       "surabaya":51130,"makassar":52320,"mumbai":48840,"chennai":49450,"kolkata":49560,
       "mundra":48617,"sydney":53655,"melbourne":54030,"brisbane":53490,"fremantle":54520,
       "porthedland":54620,"darwin":54670,"cairns":53340,"aomori":61270,"hakodate":61190,
       "niigata":61870,"maizuru":61800,"sendai":61350,"portmoresby":53160,"honiara":57120,
       "suva":55540,"odesa":43650,"chornomorsk":43645,"pivdennyi":43655,"mykolaiv":43670,
       "kherson":43680,"izmail":43625,"sevastopol":43760,"yalta":43790,"feodosiya":43850,
       "kerch":43900,"berdyansk":44000,"mariupol":44010,"constanta":43560,"varna":43510,
       "burgas":43500,"istanbul":43420,"samsun":44450,"trabzon":44390,"batumi":44350,
       "novorossiysk":44200,"sochi":44240,"everglades":8630,"mariel":10090,"cienfuegos":10540,
       "santiago":10370,"gerona":10550,"maizuruEast":61800,"toba":61500,"izuhara":62440,
       "hakata":62430,"ryotsu":61890,"portsaid":45140,"ismailia":48050,"suezPort":48040,
       "canakkale":44690,"eceabat":43370,"gelibolu":43380,"adenPort":48190,"djiboutiOld":47850,
       "melaka":49970,"pelepas":51587,"anyer":50930,"khasab":48259,"khorfakkan":48263,
       "fujairah":48262,"saqr":48264,"doverPort":35710,"calais":35750,"bangkok":57450,
       "colon":9865,"balboa":15410,"algeciras":38310,"tangermed":45753,"arenas":14100,
       "delgada":14080,"jetty6":61650,"jetty7":61640,"mizushima":61595,"tamashima":61595,
       "uno":61580,"takamatsu":61940}
extra={
    'shimonoseki':(61700,'下関港'),'moji':(62140,'門司港'),'kokura':(62130,'小倉港区'),
    'tobata':(62115,'戸畑港区'),'wakamatsu':(62120,'若松港区'),'osaka':(61550,'大阪港'),
    'kobe':(61560,'神戸港'),'himeji':(61567,'姫路港'),'nagoya':(61480,'名古屋港'),
    'yokkaichi':(61490,'四日市港'),'kinuura':(61470,'衣浦港'),'sakai':(61547,'堺泉北港'),
    'wakayama':(61545,'和歌山下津港'),'imabari':(62070,'今治港'),'matsuyama':(62030,'松山港'),
    'sakaide':(62110,'坂出港'),'fukuyama':(61605,'福山港'),'niihama':(62080,'新居浜港'),
    'onomichi':(61630,'尾道糸崎港'),'amagasaki':(61555,'尼崎西宮芦屋港・尼崎')
}
points=json.loads(subprocess.check_output(['node','scripts/harbour-points.mjs'],cwd=root))
def record(number):
    rows=[r for r in records if float(r[1])==number]
    if len(rows)!=1: raise ValueError((number,len(rows)))
    return rows[0]
for key,(number,name) in extra.items():
    r=record(number)
    match[key]=number
    points.append([key,name,round(float(r[108]),6),round(float(r[107]),6),'WPI',r[3]])
out=[]
for key,name,x,y,source,en in points:
    ref=match.get(key)
    if ref:
        r=record(ref)
        if math.hypot((float(r[108])-x)*math.cos(math.radians(y)),float(r[107])-y)*111>20:
            raise ValueError((key,r[3]))
        vals=[float(r[i]) for i in (19,22,23,24)]
        info=[ref,r[3],*[n if 0<n<500 else None for n in vals],r[49]=='Yes',r[46]=='Yes',
              [i-69 for i in range(69,76) if r[i]=='Yes']]
    else: info=None
    out.append([key,name,x,y,source,en,info])
(root/'data/harbour-index.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in out)+'\n]\n',encoding='utf-8')
print(len(out),len(match))
