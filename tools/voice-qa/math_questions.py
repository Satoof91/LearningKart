"""Arabic math questions as one natural sentence each (owner's choice «B», 19 Nov 2026):
«اثْنَان، زَائِدْ، وَاحِد، يُسَاوِي؟» for every question the addition and subtraction levels can ask.
  python tools/voice-qa/math_questions.py [id1,id2]  -> assets/voice/math-ar-<op>-<a>-<b>.mp3 + math-questions.json report
Voice: ar-QA-AmalNeural at -15% (the voice the Chatterbox clips copy), silence trimmed. Every clip is heard by Whisper
(large-v3-turbo) and must contain both numbers and the sign; «يُسَاوِي» may be written «يسوي/يوسوي» by Whisper in a
sentence (its habit on this word), so the check only needs the word to start with «ي…س». A failing clip is retried
with a slower rate. The texts must match mathQuestion() in src/data.js."""
import os, json, asyncio, subprocess, re
import numpy as np, edge_tts
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
SAY = ['صِفْر', 'وَاحِد', 'اثْنَان', 'ثَلَاثَة', 'أَرْبَعَة', 'خَمْسَة', 'سِتَّة', 'سَبْعَة', 'ثَمَانِيَة', 'تِسْعَة', 'عَشَرَة']
OPS = {'add': 'زَائِدْ', 'sub': 'نَاقِصْ'}
def text(op, a, b): return f'{SAY[a]}، {OPS[op]}، {SAY[b]}، يُسَاوِي؟'
# every question the levels can ask (src/addition.js): sums 2..10; subtraction b<a, plus b=0 / b=a up to 6
def questions():
    q = [('add', a, b) for a in range(0, 11) for b in range(0, 11) if 2 <= a + b <= 10]
    q += [('sub', a, b) for a in range(2, 11) for b in range(1, a)]
    q += [('sub', a, 0) for a in range(2, 7)] + [('sub', a, a) for a in range(2, 7)]
    return q

# Whisper writes digits, and drops the final ة at a pause («سبع» for «سَبْعَة»): both count as heard
WORDS = {0: ['صفر', '0'], 1: ['واحد', '1'], 2: ['اثنان', 'اثنين', 'إثنان', '2'], 3: ['ثلاثة', 'ثلاثه', 'سلاسة', 'ثلاث', '3'], 4: ['أربعة', 'أربعه', 'اربعة', 'اربعه', 'أربع', '4'],
         5: ['خمسة', 'خمسه', 'خمس', '5'], 6: ['ستة', 'سته', 'ست', '6'], 7: ['سبعة', 'سبعه', 'سبع', '7'], 8: ['ثمانية', 'ثمانيه', 'ثماني', '8'], 9: ['تسعة', 'تسعه', 'تسع', '9'], 10: ['عشرة', 'عشره', 'عشر', '10']}
# «7-2»: Whisper writes the spoken «ناقص» as a minus sign between two numbers
def strip(s): return re.sub(r'[ً-ْـ،؟?.,!]', ' ', re.sub(r'(\d)\s*-\s*(\d)', r'\1 ناقص \2', s))
def heard_ok(op, a, b, heard):
    toks = strip(heard).split()
    def find(n, start):
        for i in range(start, len(toks)):
            if any(toks[i] == w or toks[i].endswith(w) for w in WORDS[n]): return i
        return -1
    i = find(a, 0)
    j = next((k for k in range(max(i, 0), len(toks)) if toks[k].startswith('زائد' if op == 'add' else 'ناقص')), -1)
    k = find(b, j + 1 if j >= 0 else 0)
    e = next((m for m in range(max(k, 0), len(toks)) if re.match(r'^[وب]?ي[وُ]?س', toks[m])), -1)
    return i >= 0 and j > i and k > j and e > k

# owner: six is said «سِتَّهْ» and three «ثَلَاثَهْ» (the ة silent, as at a pause), never «سِتَّت». The voice is given the
# numbers three to ten with a ه; «سِتَّةَ عَشَر» keeps its ت
def six(t): return re.sub('(ثَلَاثَ|أَرْبَعَ|خَمْسَ|سِتَّ|سَبْعَ|ثَمَانِيَ|تِسْعَ|عَشَرَ)ة(?![ً-ِ])', r'\1هْ', t)
def load(f): return np.frombuffer(subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-']), np.int16).astype(np.float32) / 32768
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'

async def gen(t, rate, path):
    raw = path + '.raw.mp3'
    await edge_tts.Communicate(t, 'ar-QA-AmalNeural', rate=rate).save(raw)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-af', TRIM, '-q:a', '4', path], check=True)
    os.remove(raw)

def main(only=None):
    model = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4)
    pad = np.zeros(8000, np.float32); report = []
    for op, a, b in questions():
        if only and f'math-ar-{op}-{a}-{b}' not in only: continue
        t, path = text(op, a, b), os.path.join(OUT, f'math-ar-{op}-{a}-{b}.mp3')
        row = {'id': f'math-ar-{op}-{a}-{b}', 'text': t}
        for rate in ['-15%', '-22%', '-8%']:
            asyncio.run(gen(six(t), rate, path))
            segs, _ = model.transcribe(np.concatenate([pad, load(path), pad]), language='ar', beam_size=5)
            heard = ' '.join(s.text.strip() for s in segs)
            row.update(rate=rate, heard=heard, ok=heard_ok(op, a, b, heard), **({'spoken': six(t)} if six(t) != t else {}))
            if row['ok']: break
        report.append(row); print(row['id'], row['rate'], 'OK ' if row['ok'] else 'BAD', heard, flush=True)
    rp = os.path.join(HERE, 'math-questions.json')
    if only and os.path.exists(rp):  # re-done clips replace their rows in the full report
        done = {r['id']: r for r in report}; report = [done.get(r['id'], r) for r in json.load(open(rp, encoding='utf-8'))]
    json.dump(report, open(rp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = [r['id'] for r in report if not r['ok']]
    print(f'{len(report) - len(bad)}/{len(report)} passed', 'failed:', bad)

if __name__ == '__main__':
    import sys
    main(set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None)  # optional: comma-separated ids to redo
