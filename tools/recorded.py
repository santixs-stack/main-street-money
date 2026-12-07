"""Collect playable notes and drum strikes from the local Logic/GarageBand library.
Only finished stereo mixes are distributed with the game.
"""
from pathlib import Path
from functools import lru_cache
import os, struct, subprocess, tempfile, wave
import numpy as np

FACTORY = Path('/Library/Application Support/Logic/EXS Factory Samples')
BASS = Path('/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files/Upright Jazz Bass')
RATE = 22050

def pitch(y):
    # Score a candidate fundamental against the first six partials. Reject noise.
    s = y[1000:5096]
    if len(s) < 4096:
        return None
    spectrum = abs(np.fft.rfft(s * np.hanning(4096), 32768))
    notes = np.arange(24, 97)
    bins = 440 * 2 ** ((notes-69)/12) * 32768 / RATE
    scores = np.zeros(len(notes))
    for partial in range(1, 7):
        at = np.rint(bins * partial).astype(int)
        scores += np.maximum.reduce([spectrum[np.clip(at+i,0,len(spectrum)-1)] for i in (-1,0,1)]) / partial
    return int(notes[np.argmax(scores)])

def prepare(dest):
    bank = {}
    for kind, name in [('keys','Steinway Piano'),('wood','Acoustic Guitar'),('amp','Vintage Strat'),('kick','SoCal Kit Kick'),('snare','SoCal Kit Snare'),('hat','SoCal Kit HiHat'),('shake','AP v2 Shaker')]:
        path = next(FACTORY.rglob(name+'_consolidated.caf'))
        with path.open('rb') as f:
            f.seek(20)
            rate,fmt,flags,_,_,channels,bits = struct.unpack('>d4s5I',f.read(32))
            assert (rate,fmt,bits)==(44100,b'lpcm',16)
        raw = np.memmap(path,mode='r',dtype='>i2',offset=4096).reshape(-1,channels)
        blocks = raw[:len(raw)//64*64].reshape(-1,64*channels)
        levels = np.max(abs(blocks.astype('i4')),axis=1)
        active = np.flatnonzero(levels>2)
        starts = active[np.r_[True,np.diff(active)>12]]*64
        drums = kind in ('kick','snare','hat','shake')
        for i,start in enumerate(starts):
            end = min(start+(32000 if drums else 125000), starts[i+1] if i+1<len(starts) else len(raw))
            y = raw[start:end].astype(np.float32).mean(axis=1)/32768
            y = (y[:len(y)//2*2].reshape(-1,2)).mean(axis=1)
            if len(y)<600 or np.max(abs(y))<.012: continue
            midi = 0 if drums else pitch(y)
            if midi is None: continue
            slot = f'{kind}_{midi}_{i%2}'
            if slot in bank: continue
            bank[slot] = y / max(.02,np.max(abs(y)))
            if drums and sum(k.startswith(kind+'_') for k in bank)==2: break
    with tempfile.TemporaryDirectory() as tmp:
        for i,path in enumerate(sorted(BASS.glob('YTK*')) + sorted((BASS.parent/'Alto Sax').glob('YT*'))):
            wav=Path(tmp)/f'{i}.wav'
            subprocess.run(['afconvert','-f','WAVE','-d','LEI16@22050',str(path),str(wav)],check=True)
            with wave.open(str(wav)) as w:
                y=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,w.getnchannels()).mean(axis=1)/32768
            midi=pitch(y)
            kind='bass' if path.parent==BASS else 'sax'
            if midi is not None:bank[f'{kind}_{midi}_{i%2}']=(y/max(.02,np.max(abs(y)))).astype('f4')
    for kind in ('keys','wood','amp','bass','kick','snare','hat','shake'):
        assert any(k.startswith(kind+'_') for k in bank),kind
    np.savez(dest,**bank)

@lru_cache(None)
def load():
    bank={}
    with np.load(os.environ['MAIN_STREET_SAMPLE_BANK']) as files:
        for key in files:
            kind,midi,_=key.split('_')
            bank.setdefault(kind,{}).setdefault(int(midi),[]).append(files[key])
    return bank

def take(kind,note,duration,variant):
    collection=load()[kind]
    root=min(collection,key=lambda k:abs(k-note))
    takes=collection[root]
    src=takes[variant%len(takes)]
    step=2**((note-root)/12)
    count=min(int(duration*RATE),int((len(src)-1)/step))
    t=np.arange(count)
    y=np.interp(t*step,np.arange(len(src)),src)
    release=min(count//2,int(.12*RATE))
    if release:y[-release:]*=np.linspace(1,0,release)
    return y
