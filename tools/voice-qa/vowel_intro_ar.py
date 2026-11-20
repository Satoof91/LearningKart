"""Arabic lines of the madd intro (ar-QA-AmalNeural at -15%, the voice of the math questions), each heard back by
Whisper (large-v3-turbo) and required to contain its key words.
  python tools/voice-qa/vowel_intro_ar.py  -> assets/voice/madd-intro-<k>.mp3 + vowel-intro-ar.json
The texts must match MADD_LINES in src/vowels.js. New Arabic clips: the owner listens before they ship."""
import os, json, asyncio, subprocess, re
import numpy as np, edge_tts
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
LINES = {
    'short': ('هَذَا صَوْتٌ قَصِير', ['هذا', 'صوت', 'قصير']),
    'alef': ('الأَلِفُ تَمُدُّ الصَّوْت', ['الألف', 'تمد', 'الصوت']),
    'waw': ('الوَاوُ تَمُدُّ الصَّوْت', ['الواو', 'تمد', 'الصوت']),
    'yaa': ('اليَاءُ تَمُدُّ الصَّوْت', ['الياء', 'تمد', 'الصوت']),
    'letters': ('هَذِهِ حُرُوفُ المَدِّ: أَلِف، وَاو، يَاء', ['حروف', 'المد', 'ألف', 'واو', 'ياء']),
}
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
def norm(s): return re.sub(r'[ً-ْـ،؟?.,!:]', ' ', s).replace('إ', 'ا').replace('أ', 'ا').replace('آ', 'ا').split()
def ok(keys, heard):
    # Whisper writes a final «ياء» without its hamza («يا»)
    h = ['ياء' if w == 'يا' else w for w in norm(heard)]
    return all(any(w == k or w.endswith(k) for w in h) for k in [norm(k)[0] for k in keys])
def load(f): return np.frombuffer(subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-']), np.int16).astype(np.float32) / 32768
async def gen(t, rate, path):
    raw = path + '.raw.mp3'
    await edge_tts.Communicate(t, 'ar-QA-AmalNeural', rate=rate).save(raw)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-af', TRIM, '-q:a', '4', path], check=True); os.remove(raw)
def main():
    model = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4)
    pad = np.zeros(8000, np.float32); rep = []
    for k, (t, keys) in LINES.items():
        path = os.path.join(OUT, f'madd-intro-{k}.mp3'); row = {'id': f'madd-intro-{k}', 'text': t}
        for rate in ['-15%', '-22%', '-8%']:
            asyncio.run(gen(t, rate, path))
            segs, _ = model.transcribe(np.concatenate([pad, load(path), pad]), language='ar', beam_size=5)
            heard = ' '.join(s.text.strip() for s in segs)
            row.update(rate=rate, heard=heard, ok=ok(keys, heard))
            if row['ok']: break
        rep.append(row); print(row['id'], row['rate'], 'OK ' if row['ok'] else 'BAD', heard, flush=True)
    json.dump(rep, open(os.path.join(HERE, 'vowel-intro-ar.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(sum(r['ok'] for r in rep), '/', len(rep), 'passed')
if __name__ == '__main__': main()
