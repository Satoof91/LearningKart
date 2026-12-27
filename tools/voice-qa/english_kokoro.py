"""All English clips of the game: Kokoro-82M (Apache 2.0), voice af_heart (owner's pick, 27 Dec 2026).
  pip install kokoro-onnx faster-whisper; KOKORO_DIR holds kokoro-v1.0.onnx and voices-v1.0.bin
  (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0)
  python english_kokoro.py make [id ...]        -> assets/voice/<id>.mp3 for every English line (SPEED=.92)
  python english_kokoro.py retake 0/2 a.json id ... -> other takes of unclear lines until both Whisper models hear them right
  python english_kokoro.py check 0/4 a.json [id ...] -> Whisper hears every 4th clip back (WHISPER=small.en)
Encoding as the other clips: mono 24 kHz 64 kbps CBR, trimmed, peak -5 dBFS, no Xing header."""
import glob, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
SR = 24000
# lines whose spelling the engine reads wrongly: what it is given instead
# (a value that starts with / is phonemes: the letter A must be its name, not the short word "a")
SAY = {'en-letter-01-sound': '/ˈeɪ ɪz fɔːɹ ˈælᵻɡˌeɪɾɚ.'}

def lines():
    t = {}
    for f in [os.path.join(OUT, 'lines.json')] + sorted(glob.glob(os.path.join(HERE, '*-lines.json'))):
        for l in json.load(open(f, encoding='utf-8')):
            if re.search('[A-Za-z]', l['text']) and not re.search('[\u0600-\u06ff]', l['text']): t[l['id']] = l['text']
    return {i: x for i, x in t.items() if os.path.exists(os.path.join(OUT, i + '.mp3'))}

def load(f, sr):
    b = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'])
    return np.frombuffer(b, np.int16).astype(np.float32) / 32768

def trim(x, thr_db=-50):  # -50: a quiet f, th or p at the start stays
    idx = np.where(np.abs(x) > np.max(np.abs(x)) * 10 ** (thr_db / 20))[0]
    return x[max(0, idx[0] - int(.03 * SR)):min(len(x), idx[-1] + int(.08 * SR))]

def encode(x, dst):
    x = x * 10 ** (-5 / 20) / np.max(np.abs(x))
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '64k',
                    '-ar', str(SR), '-ac', '1', '-write_xing', '0', dst], input=np.round(x * 32767).astype('<i2').tobytes(), check=True)

def engine():
    from kokoro_onnx import Kokoro
    d = os.environ.get('KOKORO_DIR', '.')
    return Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))
def say(k, t, speed):
    ph = t.startswith('/')
    return trim(k.create(t.lstrip('/'), voice='af_heart', speed=speed, lang='en-us', is_phonemes=ph)[0].astype(np.float32))

def make(only):
    k = engine()
    todo = {i: t for i, t in lines().items() if not only or i in only}
    for i, t in todo.items():
        encode(say(k, SAY.get(i, t), float(os.environ.get('SPEED', '.92'))), os.path.join(OUT, i + '.mp3'))
    print('made', len(todo))

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def word(w):
    if not w.isdigit(): return w
    n = int(w)
    return ONES[n] if n < 20 else TENS[n // 10] + (ONES[n % 10] if n % 10 else '') if n < 100 else 'onehundred' if n == 100 else w
SAME = {'cart': 'kart', '10s': 'tens', 'ate': 'eight', 'plumb': 'plum', 'x': 'times', 'sea': 'c'}
def norm(s): return ''.join(word(SAME.get(w, w)) for w in re.sub('[^a-z0-9 ]', ' ', s.lower().replace("'", '').replace('\u2019', '')).split())

def check(part, dst, only):
    from faster_whisper import WhisperModel
    k, n = map(int, part.split('/')); m = WhisperModel(os.environ.get('WHISPER', 'small.en'), device='cpu', compute_type='int8', cpu_threads=max(1, 4 // n))
    pad = np.zeros(8000, np.float32); rep = []
    for i, t in [x for x in lines().items() if not only or x[0] in only][k::n]:
        x = load(os.path.join(OUT, i + '.mp3'), 16000)
        heard = ' '.join(s.text.strip() for s in m.transcribe(np.concatenate([pad, x, pad]), language='en', beam_size=5)[0])
        rep.append(dict(id=i, text=t, heard=heard, ok=norm(heard) == norm(t), seconds=round(len(x) / 16000, 2)))
    json.dump(rep, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(part, sum(r['ok'] for r in rep), '/', len(rep))

def retake(part, dst, only):
    """Unclear lines: other speeds and endings, the first take heard right by both Whisper models stays."""
    from faster_whisper import WhisperModel
    k, n = map(int, part.split('/')); th = max(1, 4 // n); eng = engine(); pad = np.zeros(8000, np.float32); rep = []
    ms = [WhisperModel(m, device='cpu', compute_type='int8', cpu_threads=th) for m in ('large-v3-turbo', 'small.en')]
    L = lines(); tmp = dst + '.mp3'
    for i in sorted(only)[k::n]:
        t = L[i]; best = None; base = SAY.get(i, t)
        for v, sp in [(base, 1.0), (base.rstrip('.!') + '.', .92), (base, .85), (base.rstrip('.!') + '!', .92), (base.rstrip('.!') + '.', .8), (base.rstrip('.!') + '!', .82), (base.rstrip('.!') + '.', 1.05)]:
            if t.endswith('?'): v = base
            encode(say(eng, v, sp), tmp); x = np.concatenate([pad, load(tmp, 16000), pad]); score = 0; heard = []
            for m in ms:
                h = ' '.join(s.text.strip() for s in m.transcribe(x, language='en', beam_size=5)[0]); heard.append(h); score += norm(h) == norm(t)
            if best is None or score > best['score']:
                best = dict(id=i, text=t, said=v, speed=sp, heard=heard, score=score, ok=score == 2); os.replace(tmp, os.path.join(OUT, i + '.mp3'))
            if score == 2: break
        rep.append(best); print(best['score'], i, best['said'], sp, best['heard'], flush=True)
    json.dump(rep, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    if sys.argv[1] == 'make': make(set(sys.argv[2:]))
    elif sys.argv[1] == 'retake': retake(sys.argv[2], sys.argv[3], set(sys.argv[4:]))
    else: check(sys.argv[2], sys.argv[3], set(sys.argv[4:]))
