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

import recorded, tempfile

def render(arg):
    idx,night,edition=arg
    key,title,root,bpm,meter,lead,comp,motif,lyric,words=SONGS[idx]
    rng=np.random.default_rng(621+idx)
    bpm=round(74+(bpm-85)*.4,1)
    beat=60/(bpm*({'home':.92,'cookies':.89,'mainstreet':.98,'dogs':.94}.get(key,.84) if night else 1))*(.5 if meter==6 else 1)
    album=edition=="radio"
    bars=48 if album else 16
    bar=meter*beat; length=round(bars*bar*RATE);mix=np.zeros((length,2))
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
    town=[1,3,5,6,3]
    motif=list(map(int,motif))
    quiet=key in ('home','study','web','bank','design','sunroom','garden')
    for j in range(bars):
        base=j*bar
        chord=progressions[idx%4][j%8] if j%16!=15 else 1
        voicing=[note(chord+d) for d in (0,2,4,6)]
        pickup=key=='cookies'
        street=key=='mainstreet'
        guitar=key in ('dogs','yard','lemonade','crafts','marketlane','plants')
        mid=album and 16<=j<32
        tail=album and j>=40
        # Leave the first pickup to the bakery bell, and the home downbeat to the room.
        entrance=.75 if j==0 and key in ('home','cookies') else 0
        if tail or key=='home' and night:
            voicing=voicing[:3]
        comp='wood' if guitar or pickup else 'amp' if key in ('car','web','study') else 'keys'
        for hit in ([.08,.58] if key in ('car','lemonade') else [.35,.69] if pickup else [.05]):
            if hit*bar<entrance or quiet and j%8==5:continue
            for k,n in enumerate(voicing):
                arp=k*(bar*.16 if guitar else .022)
                play(comp,n-12 if n>69 else n,base+hit*bar+arp,bar*(.42 if pickup else .72),.115,.26+.105*k)
        bass_in=not (album and (j<4 or tail)) and not (quiet and j%8<2)
        if bass_in:
            play('bass',note(chord)-24,base+entrance,bar*.45,.21,.5)
            if not night and not quiet:
                play('bass',note(chord+4)-24,base+bar*.67,bar*.23,.13,.5)
        groove=not quiet and key!='dogs' and not (street and night) and not tail and not (album and j<4)
        if groove:
            play('kick',0,base+entrance,.3,.20 if not night else .11,.48)
            for k in ([1,3] if meter==4 else [2]):
                play('snare',0,base+bar*k/(4 if meter==4 else 3)+.038,.18,.095,.58)
            for pos in ([.14,.40,.64,.90] if meter==4 else [.19,.52,.86]):
                play('shake' if pickup or guitar else 'hat',0,base+bar*pos,.10,.052,.68)
        if edition=='prep' or edition=='rush':
            for pos in ([.33,.70] if edition=='prep' else [.16,.50,.83]):
                play('shake',0,base+bar*pos,.13,.11,.62)
        if key=='dogs' and edition=='creek':continue
        if j%4==3 or quiet and j%8 in (4,5) or tail and j%2:continue
        if key=='car' and edition=='idle' and j%2:continue
        shared=key in ('home','mainstreet','dogs','cookies') and j%8 in (0,1)
        phrase=(town[:3] if j%8==0 else town[3:]) if shared else [motif[(j+k)%6] for k in range(2 if quiet else 3)]
        if mid:phrase=[motif[(5-j-k)%6]+(2 if j%4==2 else 0) for k in range(3)]
        instrument=('keys' if quiet or pickup else 'sax' if street or key=='grocer' else 'wood' if guitar else 'amp')
        if (pickup and j%4==2) or mid:instrument='wood'
        if night and key in ('home','mainstreet'):instrument='keys' if key=='home' else 'wood'
        for k,deg in enumerate(phrase):
            pos=([.03,.29,.61] if shared else [.09,.47,.73])[k]
            when=base+entrance+pos*(bar-entrance)
            play(instrument,note(deg)+(0 if night or key=='home' else 12),when,bar*(.34 if k==len(phrase)-1 else .22),.22,.52)
    if album and key=='cookies':
        # Door bell, latch and chair movement frame the after-hours performance.
        t=np.arange(int(.85*RATE))/RATE
        for offset,hz in [(0,880),(.13,1046.5)]:
            add(np.sin(2*np.pi*hz*t)*np.exp(-7*t)+.27*np.sin(2*np.pi*2.7*hz*t)*np.exp(-12*t),offset,.16,.36)
        for when,dur,gain in [(.32,.055,.09),(bars*bar-.74,.36,.052)]:
            t=np.arange(int(dur*RATE))/RATE
            scrape=np.convolve(rng.normal(size=len(t)),np.ones(12)/12,mode='same')
            add(scrape*np.sin(np.pi*t/dur)**2,when,gain,.65)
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
    if edition:dest=dest.with_name(dest.stem+'-'+edition+'.mp3')
    if album:
        mix[-RATE*2:]*=np.linspace(1,0,RATE*2)[:,None]
    encode_mp3(dest,(mix*32767).astype('<i2'))

def encode_mp3(dest,pcm):
    lib=ctypes.CDLL(os.environ.get('LAME_LIBRARY') or ctypes.util.find_library('mp3lame'))
    lib.lame_init.restype=ctypes.c_void_p
    enc=ctypes.c_void_p(lib.lame_init())
    try:
        for name,value in [('in_samplerate',RATE),('num_channels',2),('brate',96)]:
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
def render_cues():
    for name,notes,full in [
        ('opening',[65,69,72,74,69,67,65,69,72,74,69,65],True),
        ('last-walk',[67,71,74,76,71,67],False),('payday',[65,69,72,65],False),
        ('puzzle',[64,71,75],False)]:
        duration=12 if full else 2.35 if name=='last-walk' else 1.4
        mix=np.zeros((int(duration*RATE),2))
        def part(kind,note,at,length,volume,pan):
            start=int(at*RATE)
            y=recorded.take(kind,note,length,note%2)[:len(mix)-start]
            mix[start:start+len(y)]+=volume*y[:,None]*np.array([1-pan,pan])
        for i,n in enumerate(notes):
            at=(.62+i*.83) if full else .03+i*(duration-.65)/len(notes)
            part('wood' if name=='last-walk' else 'keys',n,at,1.2,.55,.52)
            if full:
                part('wood',n+12,at+.10,.70,.23,.31)
                if i%3==0:part('bass',n-24,at,1.9,.45,.48)
                if i%2:part('snare',0,at+.04,.16,.16,.58)
        if full:
            t=np.arange(int(.6*RATE))/RATE
            mix[:len(t)]+=(np.sin(2*np.pi*698.46*t)*np.exp(-9*t))[:,None]*.2
        mix[-int(.28*RATE):]*=np.linspace(1,0,int(.28*RATE))[:,None]
        encode_mp3(ROOT/'dist/audio'/(name+'.mp3'),(np.clip(mix,-.93,.93)*32767).astype('<i2'))

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        os.environ['MAIN_STREET_SAMPLE_BANK']=str(Path(tmp)/'recordings.npz')
        recorded.prepare(os.environ['MAIN_STREET_SAMPLE_BANK'])
        render_cues()
        with ProcessPoolExecutor(max_workers=4) as pool:list(pool.map(render,[(i,n,e) for i,row in enumerate(SONGS) for n in (False,True) for e in (['']+{'home':['prep'],'cookies':['rush'],'dogs':['creek'],'car':['idle']}.get(row[0],[])+(['radio'] if (row[0],n) in [('cookies',True),('home',True),('mainstreet',False)] else []))]))
