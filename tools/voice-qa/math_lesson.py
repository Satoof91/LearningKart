"""The lines of the addition / subtraction lesson (MATH_LESSON in src/data.js), each heard back by Whisper.
  npm run voice                              -> assets/voice/lines.json (the texts, straight from the game code)
  python tools/voice-qa/math_lesson.py       -> assets/voice/math-lesson-<lang>-<op>-<n>.mp3 + math-lesson.json
Voices: ar-QA-AmalNeural at -15% and en-US-JennyNeural at +0% (the one Arabic and the one English game voice),
silence trimmed. A line that is not heard back closely enough is retried at two other rates; one that never passes
is kept at the usual rate and marked BAD in the report. New clips: the owner listens before they ship."""
import os, json, asyncio, subprocess, re, difflib
import numpy as np, edge_tts
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
REPORT = os.path.join(HERE, 'math-lesson.json')
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'

def ar_norm(s):
    s = re.sub(r'[ً-ْـ]', '', s)
    s = re.sub(r'[أإآ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    return re.sub(r'[^ء-ي]+', ' ', s).strip()
def en_norm(s): return ' '.join(re.sub(r'[^a-z ]', ' ', s.lower()).split())
def ok(lang, text, heard):
    n = en_norm if lang == 'en' else ar_norm
    return difflib.SequenceMatcher(None, n(heard), n(text)).ratio() >= (0.9 if lang == 'en' else 0.85)
# a line that ends on a bare consonant is given a sukun and a full stop, so the voice does not add a vowel at the end
def pausal(t): return re.sub('([ء-ي])$', r'\1ْ.', t)
def load(f): return np.frombuffer(subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-']), np.int16).astype(np.float32) / 32768
async def gen(t, voice, rate, path):
    raw = path + '.raw.mp3'
    await edge_tts.Communicate(t, voice, rate=rate).save(raw)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-af', TRIM, '-q:a', '4', path], check=True); os.remove(raw)

def main():
    lines = [l for l in json.load(open(os.path.join(OUT, 'lines.json'), encoding='utf-8')) if l['id'].startswith('math-lesson-')]
    model = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4)
    pad = np.zeros(8000, np.float32); rep = []
    for l in lines:
        en = l.get('lang') == 'en'; lang = 'en' if en else 'ar'
        voice, rates = ('en-US-JennyNeural', ['+0%', '-10%', '+5%']) if en else ('ar-QA-AmalNeural', ['-15%', '-22%', '-8%'])
        say = l['text'] if en else pausal(l['text'])
        path = os.path.join(OUT, l['id'] + '.mp3'); row = {'id': l['id'], 'text': l['text']}
        if say != l['text']: row['spoken'] = say
        for rate in rates:
            asyncio.run(gen(say, voice, rate, path))
            segs, _ = model.transcribe(np.concatenate([pad, load(path), pad]), language=lang, beam_size=5)
            heard = ' '.join(s.text.strip() for s in segs)
            row.update(rate=rate, heard=heard, ok=ok(lang, l['text'], heard))
            if row['ok']: break
        else:
            asyncio.run(gen(say, voice, rates[0], path)); row['rate'] = rates[0]
        rep.append(row); print(row['id'], row['rate'], 'OK ' if row['ok'] else 'BAD', heard, flush=True)
    json.dump(rep, open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(sum(r['ok'] for r in rep), '/', len(rep), 'passed')

if __name__ == '__main__': main()
