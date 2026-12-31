# builds the crash and scrape sounds from recorded material (see UCUNCU-TARAF-LISANSLARI.md)
import sys,glob,os,json,base64,subprocess;sys.path.insert(0,'/tmp/s2')
import numpy as np
from an import rd
from scipy.signal import butter,sosfilt,resample_poly
SR=32000;F='/tmp/s2/filmcow-recorded-sounds/';G=glob.glob('/tmp/s1/d_game*/package/public/sounds')[0]+'/'
C={}
def src(n):
    if n not in C:
        x=rd(F+n+'.wav' if n[1]=='/' else G+n+'.mp3').astype(float);e=np.abs(x);i=np.argmax(e>e.max()*.12);C[n]=x[max(0,i-60):]/(e.max())
    return C[n]
def pitch(x,r): # r<1: slower and heavier, like a bigger object
    n=int(len(x)/r);return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def flt(x,t,f,o=2): return sosfilt(butter(o,f,t,fs=SR,output='sos'),x)
def lay(out,n,g,at=0,r=1,hp=0,lp=0,dur=9,skip=0,fade=.12):
    x=pitch(src(n)[int(skip*SR):],r)[:int(dur*SR)].copy()
    if hp:x=flt(x,'highpass',hp)
    if lp:x=flt(x,'lowpass',lp)
    k=min(len(x),int(fade*SR));x[-k:]*=np.linspace(1,0,k)**2
    i=int(at*SR);m=min(len(x),len(out)-i);out[i:i+m]+=g*x[:m]
def finish(x,drive,att=.002):
    x=flt(x,'highpass',38);x/=np.abs(x).max()
    y=np.tanh(x*drive)/np.tanh(drive);k=int(.18*SR);y[-k:]*=np.linspace(1,0,k)**1.5;return y/np.abs(y).max()*.93
deb=[8,4,14,12,7,3];cool=[8,4,7,1,3,6]
def crash(kind,sev,v):
    L=[.62,1.25,2.1][sev]+(.15*v if sev else 0);o=np.zeros(int(L*SR));w=[.93,1,1.07][v]
    door=f'C/car sedan door shut {[5,3,7][v]}';cc=f'opengameart/car_crash-{1+v%2}';D=lambda j:f'C/crashing through debris {deb[(v*2+j)%6]}'
    if sev==0:
        lay(o,door,1.0,0,.82*w);lay(o,f'B/body hits metal {[10,12,6][v]}',.34,.002,.62*w,lp=5200,dur=.4);lay(o,D(1),.42,.004,.85*w,dur=.32,fade=.2);lay(o,cc,.30,0,1.05*w,dur=.35,fade=.25)
        if kind:lay(o,f'M/metal clang {[1,5,4][v]}',.30,.004,.75*w,dur=.5,fade=.35)
        return finish(o,1.3)
    big=sev==2
    lay(o,cc,1.0,0,(.84 if big else .97)*w);lay(o,D(0),.80 if big else .62,.006,(.70 if big else .82)*w,dur=1.3,fade=.5)
    lay(o,f'W/water cooler slam {cool[(v+kind*3)%6]}',.62 if big else .42,0,(.62 if big else .75)*w,lp=4200,dur=.9,fade=.5)
    lay(o,door,.75 if big else .6,0,(.55 if big else .68)*w);lay(o,f'impact-sounds/impactPlate_heavy_00{v}',.55 if big else .35,0,.8)
    lay(o,f'C/chain basket falling {[10,8,13][v]}',.42 if big else .24,.05,(.8 if big else .95)*w,hp=900,lp=9500,dur=.9,fade=.6);lay(o,f'H/hammer hits glass {[2,5,4][v]}',.30 if big else .16,.03,.9*w,hp=500,lp=9000,dur=.7,fade=.5)
    lay(o,f'P/plastic siding strain {[3,9,6][v]}',.34 if big else .2,.05,.8*w,skip=.5,dur=.8,fade=.5)
    if big:
        lay(o,D(1),.42,.19+.04*v,.78*w,dur=1.1,fade=.6);lay(o,f'opengameart/car_crash-{2-v%2}',.38,.12,.72*w,dur=1.5,fade=.8);lay(o,f'C/ceramic statue breaking {1+v}' if os.path.exists(F+f'C/ceramic statue breaking {1+v}.wav') else f'P/plastic cascade {[13,3,7][v]}',.15,.42,.9,hp=900,fade=.4);lay(o,f'P/plastic cascade {[13,3,5][v]}',.13,.75,.85,hp=500,fade=.4)
    if kind:
        lay(o,f'M/metal clang {[3,2,3][v]}',.40 if big else .32,.004,(.62 if big else .74)*w,hp=130,lp=3500,dur=1.1,fade=.8);lay(o,f'B/body hits metal {[10,11,10][v]}',.35,.03,.55*w,lp=4500,dur=.6,fade=.4);lay(o,f'S/scraping across floor {[3,4,3][v]}',.3,.12,.9,skip=1.8,dur=1.0,fade=.7)
    return finish(o,2.4 if big else 1.9)
def scrape():
    n=int(2.6*SR);o=np.zeros(n)
    for m,g,r,s,lp in[('S/scraping across floor 4',.9,.72,1.0,7000),('S/scraping across floor 3',.6,.8,.9,7000),('M/metal dragged on floor 16',.55,.55,.3,5200),('M/metal dragged on floor 18',.4,.5,.2,5000)]:
        x=pitch(src(m)[int(s*SR):],r)
        while len(x)<n:x=np.concatenate([x,x[::-1]])
        e=np.sqrt(np.convolve(x[:n]**2,np.ones(3200)/3200,'same'))+.02;o+=g*flt(x[:n]/e**.6,'lowpass',lp)
    k=int(.35*SR);y=o[:-k].copy();u=np.linspace(0,1,k);y[:k]=o[:k]*np.sqrt(u)+o[-k:]*np.sqrt(1-u);return y/np.sqrt((y**2).mean())*.16
if __name__=='__main__':
    O='/home/claude/ses/';out={};tot=0
    def save(k,x):
        global tot
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-',O+k+'.wav'],input=np.clip(x,-1,1).astype(np.float32).tobytes(),check=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i',O+k+'.wav','-b:a','72k','-ar','32000',O+k+'.mp3'],check=True);b=open(O+k+'.mp3','rb').read();tot+=len(b);out[k]=base64.b64encode(b).decode()
    for kind in(0,1):
        for s in(0,1,2):
            for v in(0,1,2):save(f'{kind}{s}{v}',crash(kind,s,v))
    save('rub',scrape());json.dump(out,open('/home/claude/oyun/sesler.json','w'));print('KB',tot//1024)
