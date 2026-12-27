"""Arabic clips for the number train and the bridge (VOICE_LINES=why-lines.json: the «why it is wrong» lines): Tala (Gradium Phonon 40m Arabic), the Arabic game voice.
  make <takes> <tala_voice.safetensors> [round] [ids...]  -> <takes>/<id>__r<round>_<n>.mp3, six takes a line, with measurements in takes-r<round>.json
  hear <takes> k/n                                        -> Whisper hears every nth take back (run the parts side by side): heard-<k>.json, resumes
  pick <takes> <report.json>                              -> the best passing take of each line goes to assets/voice/<id>.mp3 (PICK_DIR: to that folder instead)
A take passes when every word is heard, the end is clean, nothing is clipped, the pace is normal and pitch / timbre are Tala's
(measured on the clips already in the game). Needs a Hugging Face sign-in with the model's terms accepted.
Owner's rule (26 Dec 2026): «عَرَبَةٌ» inside a sentence is said with its t, not as «عربه»."""
import os, sys, json, re, math, glob, subprocess, shutil, unicodedata
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); VOICE = os.path.join(HERE, '..', '..', 'assets', 'voice'); SR = 24000
LINES = [l for l in json.load(open(os.path.join(HERE, os.environ.get('VOICE_LINES', 'mathgames-lines.json')), encoding='utf-8')) if l.get('lang') != 'en']
def say(t):
    """the spelling the model gets: a taa marbuta with a vowel mark is said as t («عَرَبَةٌ وَاحِدَة»), as written; at a pause it is h"""
    return re.sub('ة(?![\u064b-\u0650])', 'ه', t)
SAY = {l['id']: say(l['text']) for l in LINES}
TRY = {
    'number-03': ['ثَلَاثَه.', 'ثَلَاثَهْ.', 'ثَلَاثَة.', 'ثَلَاثَه!', 'ثلاثه.', 'ثَلَاثَةْ.'],
    'ntrain-ar-go': ['اِضْغَطْ عَلَى السَّيَّارَتِ لِتَنْطَلِق.', 'اِضْغَطْ عَلَى السَّيَّارَتِ، لِتَنْطَلِق.', 'اِضْغَطْ عَلَى السَّيَّارَةِ لِتَنْطَلِقْ!'],
    'why-ar-hfa': ['الفَتْحَةُ شَرْطَتٌ فَوْقَ الحَرْف.', 'الفَتْحَةُ شَرْطَتُنْ فَوْقَ الحَرْف.', 'الفَتْحَتُ شَرْطَتُنْ فَوْقَ الحَرْف.'],
    'why-ar-hki': ['الكَسْرَةُ شَرْطَتٌ تَحْتَ الحَرْف.', 'الكَسْرَةُ شَرْطَتُنْ تَحْتَ الحَرْف.', 'الكَسْرَتُ شَرْطَتُنْ تَحْتَ الحَرْف.'],
    'why-ar-letter-11': ['الزَّايْ فَوْقَهَا نُقْطَه.', 'الزَّاي، فَوْقَهَا نُقْطَه.', 'الزَّايُ فَوْقَهَا نُقْطَه!', 'الزَّايُ، فَوْقَهَا نُقْطَه.', 'أَلزَّايْ، فَوْقَهَا نُقْطَه.', 'الزاي فوقها نقطه.'],
    'why-ar-letter-17': ['الظَّاءُ، لَهَا عَصَا طَوِيلَه، وَفَوْقَهَا نُقْطَه.', 'الظَّاء، لَهَا عَصَا طَوِيلَه، وَفَوْقَهَا نُقْطَه.', 'أَلظَّاءُ لَهَا عَصَا طَوِيلَه، وَفَوْقَهَا نُقْطَه.', 'الظاء لها عصا طويله، وفوقها نقطه.', 'الظَّاءْ لَهَا عَصَا طَوِيلَه، وَفَوْقَهَا نُقْطَه.', 'الظَّـاءُ لَهَا عَصَا طَوِيلَه، وَفَوْقَهَا نُقْطَه.'],   # other spellings for a second round (from round 4 on), where the first one came out wrong
    'bridge-ar-few': ['أَلْأَلْوَاحُ لَا تَكْفِي!', 'الأَلْوَاح، لَا تَكْفِي!', 'الأَلوَاحُ لا تَكفي.', 'الألواح لا تكفي!', 'أَلأَلْوَاحُ لَا تَكْفِي.', 'اَلْ أَلْوَاحُ لَا تَكْفِي!'],
    'bridge-ar-many2': ['لَوحَانِ زَائِدَان.', 'لوحان زائدان!', 'لَوْحَان، زَائِدَان!', 'لَوْحَانْ زَائِدَان!', 'لَّوْحَانِ زَائِدَان!', 'لَاوْحَانِ زَائِدَان!'],
    'ntrain-ar-is2': ['هَاتَانِ عَرَبَتَان!', 'هَاتَانْ عَرَبَتَان.', 'هَاتَان عَرَبَتَان.']}
REF = ['num-ar-3', 'mul-line-ar-t0', 'math-ar-add-2-3', 'math-ar-add-3-1', 'praise-1', 'letter-16-intro', 'letter-18-wrong', 'num-ar-60', 'haraka-16-intro', 'word-01-intro', 'word-09-intro', 'mul-line-ar-t2']
DIGIT = {str(k + 1): set(v.split()) for k, v in enumerate(['واحد واحده', 'اثنان اثنين', 'ثلاث ثلاثه', 'اربع اربعه', 'خمس خمسه', 'ست سته', 'سبع سبعه', 'ثماني ثمانيه', 'تسع تسعه', 'عشر عشره'])}
DIGIT['0'] = {'صفر'}

def words(t):
    t = unicodedata.normalize('NFKC', t); t = re.sub('[\u064b-\u0652\u0640\u0670]', '', t); t = re.sub('[أإآ]', 'ا', t).replace('ى', 'ي').replace('ة', 'ه')
    return re.sub(r'[^\u0621-\u064a0-9 ]', ' ', t).split()
KASRA = {'ابني': 'ابن', 'هاتاني': 'هاتان', 'اعطي': 'اعط', 'عصي': 'عصا'}   # the short i at the end written as a letter, and عصى for عصا: the same words, spelled by ear
BIG = {l['id'].split('-')[2]: ' '.join(words(re.split('،| قِسْمَةُ', l['text'])[0])) for l in LINES if re.match('(div|num)-ar-', l['id'])}   # «14» for «أربعة عشر»: Whisper writes numbers as digits
def same(a, b):
    """the same words; a digit counts as its number word, and where Whisper puts a space does not matter"""
    a = re.sub(r'\d{2,}', lambda m: BIG.get(m.group(0), m.group(0)), a.replace('÷', ' قسمة ').replace('=', ' يساوي ')) if BIG else a
    a, b = [KASRA.get(w, w) for w in words(a)], words(b); return ''.join(a) == ''.join(b) or (len(a) == len(b) and all(x == y or y in DIGIT.get(x, ()) for x, y in zip(a, b)))
def load(f, sr):
    b = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(sr), '-']); return np.frombuffer(b, np.int16).astype(np.float32) / 32768
def trim(x, thr_db=-40):
    i = np.where(np.abs(x) > np.max(np.abs(x)) * 10 ** (thr_db / 20))[0]; return x[max(0, i[0] - int(.03 * SR)):min(len(x), i[-1] + int(.08 * SR))]
def encode(x, dst):
    x = x * 10 ** (-5 / 20) / np.max(np.abs(x))
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '64k',
                    '-ar', str(SR), '-ac', '1', '-write_xing', '0', dst], input=np.round(x * 32767).astype('<i2').tobytes(), check=True)
def spans(x, sr, thr_db=-32, min_gap=.12):
    fr = sr // 100; e = np.array([np.sqrt(np.mean(x[k:k + fr] ** 2)) for k in range(0, len(x) - fr, fr)]); on = np.where(e > e.max() * 10 ** (thr_db / 20))[0]; out = []
    for k in on:
        if out and (k - out[-1][1]) * .01 < min_gap: out[-1][1] = k + 1
        else: out.append([k, k + 1])
    return [(a * .01, b * .01) for a, b in out]
def rms(x, sr):
    fr = sr // 40; a = np.array([np.sqrt(np.mean(x[i:i + fr] ** 2)) for i in range(0, len(x) - fr, fr)]); a = a[a > a.max() * .1]; return 20 * math.log10(np.sqrt(np.mean(a ** 2)))
def pitch(x):
    import parselmouth
    f = parselmouth.Sound(x.astype(np.float64), sampling_frequency=16000).to_pitch(time_step=.01, pitch_floor=100, pitch_ceiling=550).selected_array['frequency']; return f[f > 0]
def timbre(x):
    import librosa
    m = librosa.feature.mfcc(y=x, sr=16000, n_mfcc=20)[1:]; e = librosa.feature.rms(y=x)[0]; k = e > e.max() * .1; return m[:, k[:m.shape[1]]].mean(axis=1)
def rounded_end(x):
    """the final h turning into a w («واحدهو»), a fault the owner heard before"""
    import parselmouth
    s = parselmouth.Sound(x.astype(np.float64), sampling_frequency=16000).to_formant_burg(time_step=.005, max_number_of_formants=5, maximum_formant=5500); end = spans(x, 16000)[-1][1]; bad = 0
    for t in np.arange(end - .14, end - .01, .01):
        a, b = s.get_value_at_time(1, t), s.get_value_at_time(2, t); bad += bool(a and b and b < 1150 and a < 550)
    return bad >= 2

def make(d, voice, rnd, only):
    import ptts
    os.makedirs(d, exist_ok=True); tts = ptts.TTS(os.environ.get('PHONON_DIR', 'hf://gradium/phonon-40m-ar'), lang='ar')   # parallel runs need a copy each; tts.add_voice('tala', voice)
    refs = [load(os.path.join(VOICE, r + '.mp3'), 16000) for r in REF]; f0 = float(np.median([np.median(pitch(r)) for r in refs])); T = np.array([timbre(r) for r in refs]); tm = T.mean(axis=0)
    lim = float(np.max(np.linalg.norm(T - tm, axis=1))) * 1.15; print('Tala: pitch %.0f Hz, timbre limit %.0f, loudness %.1f..%.1f dB' % (f0, lim, min(rms(r, 16000) for r in refs), max(rms(r, 16000) for r in refs)), flush=True)
    rows = []
    for l in LINES:
        if only and l['id'] not in only: continue
        base = SAY[l['id']]; forms = TRY.get(l['id'], [base] + ([base.replace('ةٍ', 'تِنْ').replace('ةُ', 'تُ'), base.replace('ةٍ', 'تِنْ')] if 30 < rnd < 40 else [base.replace('ةٌ', 'تُنْ'), base.replace('ةٌ', 'تُنْ').replace('ةٍ', 'تِنْ'), base.replace('ةٌ', 'تُن')] if rnd > 40 else [])) if rnd > 3 else [base]; n = len(''.join(words(l['text'])))
        for k in range(int(os.environ.get('TAKES', 6 if rnd < 4 else 12))):
            text = forms[k % len(forms)]; text += '' if text[-1] in '؟!.:' else '.'
            temp = (.3, .5, .7)[(k + k // 6) % 3]; seed = 91000 + 1000 * rnd + k
            raw = np.asarray(tts.synth(text, voice='tala', seed=seed, temperature=temp), dtype=np.float32); f = '%s__r%d_%d.mp3' % (l['id'], rnd, k); p = os.path.join(d, f); encode(trim(raw), p)
            x = load(p, 16000); sp = spans(x, 16000); talk = sum(b - a for a, b in sp); v = pitch(x); st = 12 * np.log2(v / np.median(v)); tail = x[-480:]
            m = dict(id=l['id'], file=f, seconds=round(len(x) / 16000, 2), pace=round(n / talk, 1), gap=round(max([sp[i + 1][0] - sp[i][1] for i in range(len(sp) - 1)] or [0]), 2), clipped=bool(np.sum(np.abs(raw) > .985) > 3),
                     burst=len(sp) > 1 and sp[-1][1] - sp[-1][0] < .12, end_db=round(20 * math.log10(np.sqrt(np.mean(tail ** 2)) / np.max(np.abs(x)) + 1e-9), 1), jumps=int(np.sum(np.abs(np.diff(st)) > 4.5)),
                     pitch=round(float(np.median(v)) / f0, 2), timbre=round(float(np.linalg.norm(timbre(x) - tm)) / lim, 2), rms=round(rms(x, 16000), 1), hoo=bool(re.search('[ةه][.؟!]*$', l['text']) and rounded_end(x)))
            m['clean'] = bool(not m['clipped'] and not m['burst'] and not m['hoo'] and m['end_db'] < -28 and 6.5 <= m['pace'] <= 13 and m['gap'] <= .5 and m['jumps'] <= 3 and abs(m['pitch'] - 1) <= .25 and m['timbre'] <= 1.1)
            rows.append(m)
        print(l['id'], sum(r['clean'] for r in rows if r['id'] == l['id']), 'of', k + 1, 'clean', flush=True)
        json.dump(rows, open(os.path.join(d, 'takes-r%d.json' % rnd), 'w', encoding='utf-8'), indent=1, default=lambda o: o.item())

def takes(d): return [r for f in sorted(glob.glob(os.path.join(d, 'takes-r*.json'))) for r in json.load(open(f, encoding='utf-8'))]
def heard(d): return {k: v for f in glob.glob(os.path.join(d, 'heard-*.json')) for k, v in json.load(open(f, encoding='utf-8')).items()}
def hear(d, part, model):
    from faster_whisper import WhisperModel
    k, n = map(int, part.split('/')); done = heard(d); wm = WhisperModel(model, device=os.environ.get('WHISPER_DEVICE', 'cpu'), compute_type='int8', cpu_threads=max(1, 8 // n)); pad = np.zeros(8000, np.float32); out = os.path.join(d, 'heard-%d.json' % k); mine = json.load(open(out, encoding='utf-8')) if os.path.exists(out) else {}
    for r in [r for r in takes(d) if r['file'] not in done][k::n]:
        x = load(os.path.join(d, r['file']), 16000); mine[r['file']] = ' '.join(s.text.strip() for s in wm.transcribe(np.concatenate([pad, x, pad]), language='ar', beam_size=5)[0]); json.dump(mine, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def pick(d, dst):
    H = heard(d); T = takes(d); rep = []
    parts = {l['id']: 1 + len(re.findall('[.:،] ', l['text'])) for l in LINES}   # more parts: a real pause between them, and more room for the melody
    TAA = {k: v for f in glob.glob(os.path.join(d, 'taa-*.json')) for k, v in json.load(open(f, encoding='utf-8')).items()}   # taa_check.py: is every vowelled ة said as t
    for r in T:
        if parts[r['id']] > 1: r['clean'] = bool(not r['clipped'] and not r['burst'] and r['end_db'] < -28 and 6.5 <= r['pace'] <= 13 and r['gap'] <= .7 and r['jumps'] <= 3 * parts[r['id']] and abs(r['pitch'] - 1) <= .25 and r['timbre'] <= 1.1)
    for l in LINES:
        t = lambda r: min([x[1] for x in TAA.get(r['file'], [])] or [-99 if re.search('ة[\u064b-\u0650]', l['text']) else 0])
        vow = lambda r: min([x[2] for x in TAA.get(r['file'], []) if len(x) > 2] or [0])   # the vowel after the t: below 0 «ta» fits better than «tun / tin»; the wrong old «ثلاثَتَ» clips have -6.6 or less
        weak = lambda r: any(len(x) > 2 and x[0].endswith('ةٌ') and x[2] < 0 for x in TAA.get(r['file'], []))
        c = [dict(r, weak=weak(r), t=t(r), vowel=vow(r), heard=H.get(r['file'], ''), match=same(H.get(r['file'], ''), l['text'])) for r in T if r['id'] == l['id']]
        if not c: continue
        good = lambda r: r['match'] and r['clean'] and r['t'] >= 0 and r['vowel'] >= -3 and not r['weak']
        cost = lambda r: (not good(r), r['t'] < 0, not r['match'], max(0, 5 - r['t']) * .4 + max(0, 1 - r['vowel']) * .5 + 3 * (KASRA.keys() & set(words(r['heard'])) != set()) + abs(r['pace'] - 9.5) * .3 + abs(r['pitch'] - 1) * 6 + r['timbre'] + r['jumps'] * .4 + max(0, r['gap'] - .15) * 3)
        b = min(c, key=cost); ok = good(b); rep.append(dict(id=l['id'], text=l['text'], heard=b['heard'], ok=ok, seconds=b['seconds'], **({'taa': [dict(word=w, score=v) for w, v, *_ in TAA[b['file']]]} if b['file'] in TAA else {})))
        if ok: shutil.copyfile(os.path.join(d, b['file']), os.path.join(os.environ.get('PICK_DIR', VOICE), l['id'] + '.mp3'))
        print(l['id'], 'OK ' if ok else 'BAD', '%d/%d match, %d all' % (sum(r['match'] for r in c), len(c), sum(good(r) for r in c)), b['file'], b['heard'], {k: b[k] for k in ('t', 'vowel', 'seconds', 'pace', 'gap', 'pitch', 'timbre', 'rms', 'jumps', 'end_db')}, '' if b['clean'] else 'NOT CLEAN')
    json.dump(rep, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(sum(r['ok'] for r in rep), 'of', len(rep), 'ok')
if __name__ == '__main__':
    a = sys.argv
    if a[1] == 'make': make(a[2], a[3], int(a[4]) if len(a) > 4 else 1, set(a[5:]))
    elif a[1] == 'hear': hear(a[2], a[3], os.environ.get('WHISPER_DIR', 'large-v3-turbo'))
    else: pick(a[2], a[3])
