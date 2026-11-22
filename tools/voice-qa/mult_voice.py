"""The clips multiplication adds (src/mult.js, mulVoiceLines()), each heard back by Whisper.
  npm run voice                                   -> assets/voice/lines.json (the texts, straight from the game code)
  python tools/voice-qa/mult_voice.py [id1,id2]   -> assets/voice/<id>.mp3 + mult-voice.json report
    num-ar-<n> / num-en-<n>   the numbers 11-100 (Arabic also 0-10, for multiplication) (answers, and the skip counting «٤، ٨، ١٢»)
    mul-ar-<a>-<b>            one natural Arabic sentence per question: «ثَلَاثَة، ضَرْب، أَرْبَعَة، يُسَاوِي؟»
    en-math-times             the English sign word
    mul-line-<lang>-<k>       the short lines of the games
Voices: ar-QA-AmalNeural at -15% and en-US-JennyNeural at +0% (the one Arabic and the one English game voice),
silence trimmed. A failing clip is retried at two other rates. Clips that already passed are kept (delete the
report row or name the id to redo one). Whisper writes numbers as digits and drops the final ة at a pause."""
import os, sys, json, asyncio, subprocess, re, difflib
import numpy as np, edge_tts
from faster_whisper import WhisperModel

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'assets', 'voice')
REPORT = os.path.join(HERE, 'mult-voice.json')
MINE = re.compile(r'^(num-(ar|en)-\d+|mul-ar-\d+-\d+|en-math-times|mul-line-(ar|en)-\w+)$')
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'

WORDS = {0: ['صفر', '0'], 1: ['واحد', '1'], 2: ['اثنان', 'اثنين', 'إثنان', '2'], 3: ['ثلاثة', 'ثلاثه', 'سلاسة', 'ثلاث', '3'], 4: ['أربعة', 'أربعه', 'اربعة', 'اربعه', 'أربع', '4'],
         5: ['خمسة', 'خمسه', 'خمس', '5'], 6: ['ستة', 'سته', 'ست', '6'], 7: ['سبعة', 'سبعه', 'سبع', '7'], 8: ['ثمانية', 'ثمانيه', 'ثماني', '8'], 9: ['تسعة', 'تسعه', 'تسع', '9'], 10: ['عشرة', 'عشره', 'عشر', '10']}
EAST = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
def ar_norm(s):
    s = re.sub(r'[ً-ْـ]', '', s.translate(EAST))
    s = re.sub(r'[أإآ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي').replace('مائه', 'مئه')
    return re.sub(r'[^0-9ء-ي]+', ' ', s).strip()
def en_norm(s): return re.sub(r'[^a-z0-9 ]', ' ', s.lower().replace('-', ' ').replace('cart', 'kart')).split()

def ok_question(a, b, heard):
    # «3 × 4 =»: Whisper may write the spoken signs as signs
    h = re.sub(r'[×xX*]', ' ضرب ', heard.translate(EAST)).replace('=', ' يساوي ')
    toks = re.sub(r'[ً-ْـ،؟?.,!]', ' ', re.sub(r'(\d)(?=\D)|(\D)(?=\d)', lambda m: m.group(0) + ' ', h)).split()
    def find(n, start):
        for i in range(start, len(toks)):
            if any(toks[i] == w or toks[i].endswith(w) for w in WORDS[n]): return i
        return -1
    i = find(a, 0)
    j = next((k for k in range(max(i, 0), len(toks)) if toks[k].startswith('ضرب')), -1)
    k = find(b, j + 1 if j >= 0 else 0)
    e = next((m for m in range(max(k, 0), len(toks)) if re.match(r'^[وب]?ي[وُ]?س', toks[m])), -1)
    return i >= 0 and j > i and k > j and e > k

def ok(id, text, heard):
    m = re.match(r'^num-(ar|en)-(\d+)$', id)
    if m:
        n = m.group(2)
        if m.group(1) == 'en': return en_norm(heard) in ([n], en_norm(text))
        h = ar_norm(heard)
        if h == n: return True
        # Whisper writes the everyday «عشرين» for «عشرون», drops the ة said at a pause, and writes «اثنى» for «اثنا»
        loose = lambda x: re.sub(r'ه( |$)', r'\1', re.sub(r'ون( |$)', r'ين\1', ar_norm(x).replace('ستا ', 'سته '))).replace('اثني', 'اثنا').replace(' ', '')
        return difflib.SequenceMatcher(None, loose(heard), loose(text)).ratio() >= 0.9
    m = re.match(r'^mul-ar-(\d+)-(\d+)$', id)
    if m: return ok_question(int(m.group(1)), int(m.group(2)), heard)
    # a sentence: Whisper may write its numbers as digits («Times 5 is half of times 10»)
    if id.startswith('mul-line-ar-'):
        words = lambda x: re.sub(r'\d+', lambda d: ar_norm(WORDS[int(d.group(0))][0]) if int(d.group(0)) in WORDS else d.group(0), ar_norm(x))
        return difflib.SequenceMatcher(None, words(heard), words(text)).ratio() >= 0.85
    EN = 'zero one two three four five six seven eight nine ten'.split()
    words = lambda x: ' '.join(EN[int(w)] if w.isdigit() and int(w) <= 10 else w for w in en_norm(x))
    return words(heard) == words(text) or (id.startswith('mul-line-en-') and difflib.SequenceMatcher(None, words(heard), words(text)).ratio() >= 0.95)

# owner: six is said «سِتَّهْ» and three «ثَلَاثَهْ» (the ة silent, as at a pause), never «سِتَّت». The voice is given the
# numbers three to ten with a ه; «سِتَّةَ عَشَر» keeps its ت
def six(t): return re.sub('(ثَلَاثَ|أَرْبَعَ|خَمْسَ|سِتَّ|سَبْعَ|ثَمَانِيَ|تِسْعَ|عَشَرَ)ة(?![ً-ِ])', r'\1هْ', t)
# a line that ends on a bare consonant and «!» was said with a kasra («هَذَا هُوَ الضَّرْبِ»: owner): the voice is given
# a sukun and a full stop
def stop(t): return re.sub('([بتثجحخدذرزسشصضطظعغفقكلمنهوي])!', r'\1ْ.', t)
def load(f): return np.frombuffer(subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', '16000', '-']), np.int16).astype(np.float32) / 32768
async def gen(t, voice, rate, path):
    raw = path + '.raw.mp3'
    await edge_tts.Communicate(t, voice, rate=rate).save(raw)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-af', TRIM, '-q:a', '4', path], check=True); os.remove(raw)

def main(only=None):
    lines = [l for l in json.load(open(os.path.join(OUT, 'lines.json'), encoding='utf-8')) if MINE.match(l['id'])]
    rep = {r['id']: r for r in json.load(open(REPORT, encoding='utf-8'))} if os.path.exists(REPORT) else {}
    def save(): json.dump([rep[l['id']] for l in lines if l['id'] in rep], open(REPORT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    model = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=4)
    pad = np.zeros(8000, np.float32)
    for n, l in enumerate(lines):
        id, t, en = l['id'], l['text'], l.get('lang') == 'en'
        path = os.path.join(OUT, id + '.mp3')
        if only and id not in only: continue
        if not only and id in rep and rep[id]['ok'] and rep[id]['text'] == t and os.path.exists(path): continue
        row = {'id': id, 'text': t}
        voice = 'en-US-JennyNeural' if en else 'ar-QA-AmalNeural'
        rates = ['+0%', '-10%', '+5%'] if en else ['-15%', '-22%', '-8%']
        # what the voice is given may differ from the line: a full stop or a closing sukun makes it stop on the
        # last letter instead of adding «ـَ» («سِتُّونَ»)
        s6 = t if en else stop(six(t)) if id.startswith('mul-line-') else six(t)
        spoken = [s6] if en or not id.startswith('num-') else [s6, s6 + '.', s6 + 'ْ', s6 + 'ْ.'] + (['مِائَة', 'مِئَهْ', 'مِيَة'] if t == 'مِئَة' else [])
        tries = [(spoken[0], r) for r in rates[:1]] + [(x, rates[0]) for x in spoken[1:]] + [(spoken[0], r) for r in rates[1:]]
        for say, rate in tries:
            for attempt in range(3):  # the network may hiccup
                try: asyncio.run(gen(say, voice, rate, path)); break
                except Exception as e:
                    if attempt == 2: raise
            segs, _ = model.transcribe(np.concatenate([pad, load(path), pad]), language='en' if en else 'ar', beam_size=5)
            heard = ' '.join(s.text.strip() for s in segs)
            row.pop('spoken', None); row.update(rate=rate, heard=heard, ok=ok(id, t, heard), **({'spoken': say} if say != t else {}))
            if row['ok']: break
        else:  # none passed: keep the plain clip at the usual rate for the listening check
            asyncio.run(gen(s6, voice, rates[0], path)); row.update(rate=rates[0]); row.pop('spoken', None); row.update({'spoken': s6} if s6 != t else {})
        rep[id] = row; print(id, row['rate'], 'OK ' if row['ok'] else 'BAD', heard, flush=True)
        if n % 10 == 0: save()
    save()
    bad = [l['id'] for l in lines if not rep.get(l['id'], {}).get('ok')]
    print(f'{len(lines) - len(bad)}/{len(lines)} passed', 'failed:', bad)

if __name__ == '__main__':
    main(set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None)
