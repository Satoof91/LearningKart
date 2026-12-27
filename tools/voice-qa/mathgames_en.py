"""English clips for the number train and the bridge, or VOICE_LINES=why-lines.json (en-US-JennyNeural, the English game voice).
  python tools/voice-qa/mathgames_en.py make            -> assets/voice/<id>.mp3 for every "en" line of mathgames-lines.json
  python tools/voice-qa/mathgames_en.py check 0/2 a.json -> Whisper hears every 2nd clip back, report in a.json (run the parts side by side)
Encoding as the other game clips: mono 24 kHz 64 kbps CBR, trimmed, peak -5 dBFS, no Xing header."""
import os, sys, json, re, math, asyncio, subprocess, tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
LINES = [l for l in json.load(open(os.path.join(HERE, os.environ.get('VOICE_LINES', 'mathgames-lines.json')), encoding='utf-8')) if l.get('lang') == 'en']
SR = 24000
NUM = dict(zip('1 2 3 4 5 6 7 8 9 10'.split(), 'one two three four five six seven eight nine ten'.split()))
NUM['10s'] = 'tens'; NUM['cart'] = 'kart'   # the same sound: Whisper cannot know our spelling

def norm_text(s): return [NUM.get(w, w) for w in re.sub(r"[^a-z0-9 ]", ' ', s.lower().replace('\u2019', "'").replace("'", '')).split()]
def load(f, sr):
    b = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'])
    return np.frombuffer(b, np.int16).astype(np.float32) / 32768
def trim(x, thr_db=-40):
    idx = np.where(np.abs(x) > np.max(np.abs(x)) * 10 ** (thr_db / 20))[0]
    return x[max(0, idx[0] - int(.03 * SR)):min(len(x), idx[-1] + int(.08 * SR))]
def encode(x, dst):
    x = x * 10 ** (-5 / 20) / np.max(np.abs(x))
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '64k',
                    '-ar', str(SR), '-ac', '1', '-write_xing', '0', dst], input=np.round(x * 32767).astype('<i2').tobytes(), check=True)

async def make(only):
    import edge_tts
    gate = asyncio.Semaphore(4)
    async def one(l):
        async with gate:
            with tempfile.TemporaryDirectory() as d:
                raw = os.path.join(d, 'raw.mp3')
                await edge_tts.Communicate(l['text'], 'en-US-JennyNeural', rate='+0%').save(raw)
                encode(trim(load(raw, SR)), os.path.join(OUT, l['id'] + '.mp3'))
    todo = [l for l in LINES if not only or l['id'] in only]
    await asyncio.gather(*(one(l) for l in todo)); print('made', len(todo))

def check(part, dst):
    from faster_whisper import WhisperModel
    k, n = map(int, part.split('/')); model = WhisperModel(os.environ.get('WHISPER_DIR', 'large-v3-turbo'), device=os.environ.get('WHISPER_DEVICE', 'cpu'), compute_type='int8', cpu_threads=8 // n)
    pad = np.zeros(8000, np.float32); rep = []
    for l in LINES[k::n]:
        x = load(os.path.join(OUT, l['id'] + '.mp3'), 16000)
        heard = ' '.join(s.text.strip() for s in model.transcribe(np.concatenate([pad, x, pad]), language='en', beam_size=5)[0])
        a = np.array([np.sqrt(np.mean(x[i:i + 400] ** 2)) for i in range(0, len(x) - 400, 400)]); a = a[a > a.max() * .1]
        r = dict(id=l['id'], lang='en', text=l['text'], heard=heard, ok=''.join(norm_text(heard)) == ''.join(norm_text(l['text'])), seconds=round(len(x) / 16000, 2),
                 peak_db=round(20 * math.log10(np.max(np.abs(x))), 1), rms_db=round(20 * math.log10(np.sqrt(np.mean(a ** 2))), 1))
        rep.append(r); print(r['id'], 'OK ' if r['ok'] else 'BAD', repr(heard), r['seconds'], r['peak_db'], r['rms_db'], flush=True)
    json.dump(rep, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    if sys.argv[1] == 'make': asyncio.run(make(set(sys.argv[2:])))
    else: check(sys.argv[2], sys.argv[3])
