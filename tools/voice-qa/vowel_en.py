"""English clips for the vowel games (en-US-JennyNeural, the English game voice), each heard back by Whisper.
  python tools/voice-qa/vowel_en.py  -> assets/voice/en-vword-<w>.mp3, en-vowel-<k>.mp3 + vowel-en.json
The texts must match EN_NEW_WORDS and VOWEL_LINES in src/vowels.js. pen / pin / pan differ only in the vowel,
so a word must be heard as exactly itself (not a neighbour) to pass."""
import os, json, asyncio, subprocess, re
import numpy as np, edge_tts
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
LINES = [(f'en-vword-{w}', w) for w in ['cap', 'bag', 'pan', 'pen', 'pin', 'fish']] + [('en-vowel-find', 'Find the singers!'), ('en-vowel-chant', 'A, E, I, O, U!'),
         ('en-vowel-intro', 'These are the vowels. They are the singers!'), ('en-vowel-inside', 'Every word has a singer inside!')]
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
def norm(s): return re.sub(r'[^a-z ]', ' ', s.lower()).split()
def ok(id, text, heard):
    h = norm(heard)
    if id == 'en-vowel-chant': return ''.join(x for x in h if len(x) <= 2)[:5] in ('aeiou',) or 'aeiou' in ''.join(h)
    return h == norm(text)
def load(f): return np.frombuffer(subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-']), np.int16).astype(np.float32) / 32768
async def gen(t, rate, path):
    raw = path + '.raw.mp3'
    await edge_tts.Communicate(t, 'en-US-JennyNeural', rate=rate).save(raw)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-af', TRIM, '-q:a', '4', path], check=True); os.remove(raw)
def main():
    model = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4)
    pad = np.zeros(8000, np.float32); rep = []
    import sys
    only = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None
    for id, t in LINES:
        if only and id not in only: continue
        path = os.path.join(OUT, id + '.mp3'); row = {'id': id, 'text': t}
        for rate in ['+0%', '-10%', '+5%']:
            asyncio.run(gen(t, rate, path))
            segs, _ = model.transcribe(np.concatenate([pad, load(path), pad]), language='en', beam_size=5)
            heard = ' '.join(s.text.strip() for s in segs)
            row.update(rate=rate, heard=heard, ok=ok(id, t, heard))
            if row['ok']: break
        rep.append(row); print(id, row['rate'], 'OK ' if row['ok'] else 'BAD', repr(heard), flush=True)
    rp = os.path.join(HERE, 'vowel-en.json')
    if only and os.path.exists(rp): done = {r['id']: r for r in rep}; rep = [done.pop(r['id'], r) for r in json.load(open(rp, encoding='utf-8'))] + list(done.values())
    json.dump(rep, open(rp, 'w', encoding='utf-8'), indent=1)
    print(sum(r['ok'] for r in rep), '/', len(rep), 'passed')
if __name__ == '__main__': main()
