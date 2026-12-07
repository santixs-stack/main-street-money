"""Render the original Main Street score. Requires NumPy and libmp3lame."""
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import os, math, ctypes, ctypes.util
import numpy as np

ROOT=Path(__file__).resolve().parents[1]
RATE=22050
# Location, song title, tonic MIDI, tempo, meter, lead, accompaniment, opening scale degrees, sung refrain.
SONGS=[
('home','Kettle by the Window',60,85,3,'piano','guitar','235321','Warm light, come home','worm lait kum hohm'),
('cookies','Flour on My Sleeves',65,111,3,'reed','guitar','353216','Rise up, warm bread','raiz up worm bred'),
('dogs','Four Paws at the Fork',67,111,4,'whistle','pluck','532356','Four paws, one trail','for pawz wun treyl'),
('lemonade','Yellow Parasol',62,108,4,'marimba','guitar','356532','Sun in my cup','sun in mai kup'),
('crafts','Thread the Sky',64,93,3,'harp','piano','612353','Red thread, blue sky','red thred bloo skai'),
('plants','Glasshouse Rain',65,84,6,'flute','harp','235653','Green leaves reach high','green leevz reech hai'),
('bike','Spokes in the Sun',62,117,4,'pluck','marimba','512356','Spin round, ride on','spin raund raid on'),
('yard','Under the Maple',60,96,6,'reed','guitar','653235','Red leaves drift down','red leevz drift daun'),
('car','Soap and Chrome',63,113,4,'electric','pluck','365135','Foam flies, wheels shine','fohm flaiz weelz shain'),
('shoes','Lace Up',65,105,4,'marimba','piano','321356','Tie tight, step light','tai tait step lait'),
('web','Little Blue Cursor',62,98,4,'glass','electric','135632','One link lights up','wun link laits up'),
('design','Paper Moons',68,92,3,'flute','electric','653132','Ink blooms on white','ink bloomz on wait'),
('devices','Copper and Tin',64,109,4,'pluck','glass','312565','Click, spark, wake up','klik spark weyk up'),
('mainstreet','Meet Me on Main',65,104,4,'reed','piano','123565','Meet me on Main','meet mee on meyn'),
('marketlane','Awning to Awning',67,109,6,'marimba','guitar','532165','Red roofs, bright stalls','red roofz brait stawlz'),
('workshoprow','Windows Full of Light',62,101,4,'electric','guitar','135623','Tap time, build dreams','tap taim bild dreemz'),
('bank','Pennies in a Pocket',63,88,3,'piano','pluck','321653','Small coins grow tall','smawl koinz groh tawl'),
('grocer','Peaches by the Pound',65,107,4,'pluck','reed','536123','Sweet plums, ripe pears','sweet plumz raip pehrz'),
('garden','Where the Bees Sleep',62,78,6,'flute','harp','235132','Soft rain, roots drink','soft reyn roots drink'),
('workshop','Last Bus to Main',67,92,4,'whistle','guitar','612532','Come ride with me','kum raid with mee'),
('study','A Lamp Left On',64,73,3,'electric','harp','356213','Turn one more page','turn wun mor peyj'),
('sunroom','Oranges at Dusk',60,81,6,'harp','flute','561323','Gold fills this room','gohld filz this room')]

# Day and evening answer-lines for each place, each fitted to four sung beats.
ANSWERS={
 'home':('Steam curls up slow','steem kurlz up sloh','Stars cross the sill','starz kros thuh sil'),
 'cookies':('Flour on my sleeves','flowr on mai sleevz','Crumbs for the moon','krumz for thuh moon'),
 'dogs':('Creek sings our tune','kreek singz aur toon','Paws pat back home','pawz pat bak hohm'),
 'lemonade':('Ice sings like bells','ais singz laik belz','Last sip of sun','last sip ov sun'),
 'crafts':('Loop back to me','loop bak too mee','Thread in the stars','thred in thuh starz'),
 'plants':('One new leaf grows','wun noo leef grohz','Close up, green leaves','klohz up green leevz'),
 'bike':('Bright spokes hum low','brait spohks hum loh','Coast down the lane','kohst daun thuh leyn'),
 'yard':('Rake to the beat','reyk too thuh beet','Rest, old shade tree','rest ohld sheyd tree'),
 'car':('Sun on the chrome','sun on thuh krohm','Tail lights roll home','teyl laits rohl hohm'),
 'shoes':('Go chase the day','goh cheys thuh dey','Step home with me','step hohm with mee'),
 'web':('Tap and say hi','tap and sey hai','Blue lights blink slow','bloo laits blink sloh'),
 'design':('Draw me a moon','draw mee uh moon','Ink dries by dusk','ink draiz bai dusk'),
 'devices':('Tin hearts beat on','tin harts beet on','Sleep, small bright spark','sleep smawl brait spark'),
 'mainstreet':('Wave as you pass','weyv az yoo pas','Street lamps shine gold','street lamps shain gohld'),
 'marketlane':('Flags catch the breeze','flagz kach thuh breez','Fold up the flags','fohld up thuh flagz'),
 'workshoprow':('Hands keep the time','handz keep thuh taim','Tools down, stars out','toolz daun starz aut'),
 'bank':('Save for the spring','seyv for thuh spring','Count sheep, dream big','kaunt sheep dreem big'),
 'grocer':('One for the road','wun for thuh rohd','Shades down, lights low','sheydz daun laits loh'),
 'garden':('Wake up, sweet pea','weyk up sweet pee','Bees fold their wings','beez fohld thehr wingz'),
 'workshop':('Next stop is home','nekst stop iz hohm','Last bus rolls home','last bus rohlz hohm'),
 'study':('One thought takes flight','wun thawt teyks flait','One lamp burns late','wun lamp burnz leyt'),
 'sunroom':('Light warms my knees','lait wormz mai neez','Moon through the glass','moon throo thuh glas')}
# Small original vocal instrument. Consonants and changing vowel resonances
# articulate four sung syllables, with portamento and delayed vibrato.
VOWELS={'ee':(330,2210,3010),'ih':(430,1950,2810),'eh':(550,1770,2640),'ae':(750,1540,2480),'ah':(740,1190,2520),'oh':(470,900,2580),'oo':(325,790,2360),'uh':(590,1300,2510),'aw':(575,945,2550),'er':(480,1410,1800)}
PHONES=[('ai','ah','ee'),('ey','eh','ee'),('au','ah','oo'),('oi','oh','ee'),('oh','oh','oo'),('oo','oo','oo'),('ee','ee','ee'),('aw','aw','aw'),('eh','eh','eh'),('er','er','er'),('ur','er','er'),('a','ae','ae'),('e','eh','eh'),('i','ih','ih'),('o','aw','aw'),('u','uh','uh')]
def voice(word,midi,dur,rng):
    ix,token,va,vb=min((word.index(k),k,a,b) for k,a,b in PHONES if k in word)
    # Prefer the full diphthong at the first vowel.
    token,va,vb=next((k,a,b) for k,a,b in PHONES if word[ix:].startswith(k))
    pre,post=word[:ix],word[ix+len(token):]
    t=np.arange(int(dur*RATE))/RATE
    f=440*2**((midi-69)/12); pitch=f*(1-.035*np.exp(-t/.045)+.0045*np.sin(2*np.pi*5.2*t)*np.minimum(t/.3,1))
    phase=2*np.pi*np.cumsum(pitch)/RATE
    move=np.clip((t/dur-.30)*1.8,0,1)
    formants=[a+(b-a)*move for a,b in zip(VOWELS[va],VOWELS[vb])]
    gain=np.minimum(t/(.055 if pre else .026),1)*np.minimum((dur-t)/.095,1)
    y=np.zeros_like(t)
    for n in range(1,min(36,int(7500/f))):
        hz=n*f
        weight=.14/n**1.55
        for center,width,amp in zip(formants,[105,155,210],[1.25,.48,.20]):
            weight+=amp*np.exp(-.5*((hz-center)/width)**2)/n**.62
        y+=weight*np.sin(n*phase+.08*n)
    noise=rng.standard_normal(len(t));noise=np.diff(noise,prepend=0)
    onset=.030 if any(c in pre for c in 'ptkbdg') else .065
    hiss=.10 if any(c in pre for c in 'sfth') else .045
    if pre:y+=hiss*noise*np.sin(np.pi*np.clip(t/onset,0,1))**2
    if post and post[-1] in 'szfthk':y+=.06*noise*np.clip((t-dur+.08)/.06,0,1)*np.minimum((dur-t)/.025,1)
    return y*gain*.39

import recorded, tempfile

def render(arg):
    idx,night=arg
    key,title,root,bpm,meter,lead,comp,motif,lyric,words=SONGS[idx]
    rng=np.random.default_rng(621+idx)
    bpm=round(74+(bpm-85)*.4,1)
    beat=60/(bpm*(.82 if night else 1))*(.5 if meter==6 else 1)
    bar=meter*beat; length=round(16*bar*RATE);mix=np.zeros((length,2))
    root+=-2 if night else 0
    degrees=[0,2,4,5,7,9,11]
    def note(deg):return root+12*((deg-1)//7)+degrees[(deg-1)%7]
    def add(samples,when,vol,pan):
        l=int(when*RATE)%length;arr=samples[:,None]*np.array([math.sqrt(1-pan),math.sqrt(pan)])*vol
        n=min(len(arr),length-l);mix[l:l+n]+=arr[:n]
        if n<len(arr):mix[:len(arr)-n]+=arr[n:]
    # Alternating takes, relaxed attacks and slightly late backbeats.
    palette={'piano':'keys','guitar':'wood','electric':'amp','harp':'wood','pluck':'amp',
             'marimba':'keys','glass':'amp','reed':'wood','flute':'keys','whistle':'wood','bass':'bass'}
    def play(what,midi,when,dur,vol,pan):
        kind=palette.get(what,what)
        y=recorded.take(kind,midi,dur,int(rng.integers(2)))
        add(y,when+rng.uniform(.002,.013),vol*rng.uniform(.89,1.03),pan)
    progressions=[[1,4,6,5,1,2,4,5],[1,6,4,5,3,6,2,5],[1,3,4,1,6,2,5,5],[4,1,2,5,6,4,2,5]]
    motif=list(map(int,motif));timings=([0,.25,.5,.75],[0,.375,.625,.875],[0,.25,.625,.75])[idx%3] if meter==4 else [0,1/3,2/3]
    for j in range(16):
        base=j*bar;chord=progressions[idx%4][j%8] if j!=15 else 1
        chordnotes=[note(chord+n) for n in (0,2,4,6)]
        if j%2:chordnotes=chordnotes[1:]+[chordnotes[0]+12]
        bass=note(chord)-24
        play('bass',bass,base,.44*bar,.19,.5)
        if not night:play('bass',bass+7,base+bar*.63,bar*.25,.095,.53)
        for pos in ([.025,.60] if not night else [.025]):
            for finger,n in enumerate(chordnotes):
                play(comp if not night else 'piano', n-12 if n>71 else n,
                     base+bar*pos+finger*.014,bar*(.44 if not night else .72),.115,.32+finger*.10)
        play('kick',0,base,.35,.27 if not night else .15,.5)
        pulse=4 if meter==4 else 3
        for k in range(pulse):
            if k%2==1 or (pulse==3 and k==2 and not night):
                play('snare',0,base+bar*k/pulse+.031,.29,.14 if not night else .058,.55)
            if not night or k%2==0:
                play('shake' if idx%3==0 else 'hat',0,base+bar*(k+.57)/pulse,.12,.065,.66)
        if not night and j%4 in (1,3):
            play('kick',0,base+bar*.65,.23,.16,.49)
        if 8<=j<=11:
            for k in range(2):
                answer=ANSWERS[key][3 if night else 1]
                pos=(j-8)*2+k
                word=(words+" "+answer).split()[pos]
                deg=motif[pos] if pos<4 else [motif[4],motif[5],2,1][pos-4]
                add(voice(word,note(deg),bar*.46,rng),base+bar*k*.5,.10,.5)
        else:
            for k,pos in enumerate(timings):
                if j%4==3 and k>0:continue
                deg=motif[(j//2*2+(k if j%2==0 else -k))%6]
                if j%4==3:deg=1 if j in (7,15) else 5
                if j>=12 and k==2:deg+=2
                dur=bar*(.7 if j%4==3 else (.21 if meter==4 else .30))
                play(('electric' if lead in ('marimba','pluck','glass') else 'flute') if night else lead,note(deg)+(12 if root<64 else 0),base+pos*bar,dur,.145,.56)
    for delay,gain in [(.071,.094),(.143,.061),(.236,.035)]:mix+=np.roll(mix[:,::-1],int(delay*RATE),axis=0)*gain
    # A soft top end and a slow, loop-periodic tape flutter.
    t=np.arange(length)
    offset=1.8*np.sin(t*2*np.pi*5/length)+.55*np.sin(t*2*np.pi*143/length)
    for ch in range(2):
        mix[:,ch]=np.interp((t+offset)%length,t,mix[:,ch],period=length)
        mix[:,ch]=.50*mix[:,ch]+.32*np.roll(mix[:,ch],1)+.18*np.roll(mix[:,ch],2)
    mix=np.tanh(mix*1.45)
    # Preserve dynamics across instruments without extreme volume differences between locations.
    mix*=min(.88/max(.01,np.max(abs(mix))),.132/max(.01,np.sqrt(np.mean(mix**2))))
    dest=ROOT/'dist/audio'/(key+('-night' if night else '-day')+'.mp3')
    encode_mp3(dest,(mix*32767).astype('<i2'))

def encode_mp3(dest,pcm):
    lib=ctypes.CDLL(os.environ.get('LAME_LIBRARY') or ctypes.util.find_library('mp3lame'))
    lib.lame_init.restype=ctypes.c_void_p
    enc=ctypes.c_void_p(lib.lame_init())
    try:
        for name,value in [('in_samplerate',RATE),('num_channels',2),('brate',64)]:
            assert getattr(lib,'lame_set_'+name)(enc,value)==0
        assert lib.lame_init_params(enc)==0
        size=int(len(pcm)*1.25)+7200
        buf=ctypes.create_string_buffer(size)
        count=lib.lame_encode_buffer_interleaved(enc,ctypes.c_void_p(pcm.ctypes.data),len(pcm),buf,size)
        assert count>=0
        with dest.open('wb') as file:
            file.write(buf.raw[:count]);count=lib.lame_encode_flush(enc,buf,size)
            assert count>=0
            file.write(buf.raw[:count])
    finally:lib.lame_close(enc)
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        os.environ['MAIN_STREET_SAMPLE_BANK']=str(Path(tmp)/'recordings.npz')
        recorded.prepare(os.environ['MAIN_STREET_SAMPLE_BANK'])
        with ProcessPoolExecutor(max_workers=4) as pool:list(pool.map(render,[(i,n) for i in range(len(SONGS)) for n in (False,True)]))
