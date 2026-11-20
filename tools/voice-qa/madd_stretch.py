"""Long vowels (madd) made from the approved short syllables: «بَ» -> «بَا», «بُ» -> «بُو», «بِ» -> «بِي».
Text-to-speech says a lone «بَا» unreliably (as "baa", or as the letter name «بَاء»), so the long clip is the SAME
recorded short syllable with only its vowel stretched (Praat PSOLA: pitch and voice unchanged). Short and long then
differ in length only, which is exactly what the madd games teach (natural madd = 2 counts, short = 1).
  python tools/voice-qa/madd_stretch.py            -> assets/voice/madd-<letter#>-<fa|ki|da>.mp3 + madd-stretch.json
Checks (lone syllables are judged with Praat, not Whisper): the stretched vowel is >= 0.45 s and >= 2.2x the short
one, and its formants (F1/F2) are nearest to its own vowel (a / i / u) among all the long clips.
ك was dropped: its «كُ» clip (the onset of كُوب) measures like an «a».
The letters must match MADD_LETTERS in src/vowels.js."""
import os, sys, json, math, subprocess, statistics
import numpy as np, parselmouth
from parselmouth.praat import call
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vowel import load, analyze, classify

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = os.path.join(HERE, '..', '..', 'assets', 'voice')
SR = 24000
# the long vowel: 2.5x the short one (the short clips already ring for ~0.2-0.3 s), between 0.5 and 0.75 s
TARGET = lambda short: min(0.75, max(0.5, 2.5 * short))

def core(snd):
    """the loud voiced stretch (the vowel) as (t0, t1), as vowel.analyze finds it"""
    inten = snd.to_intensity(minimum_pitch=70, time_step=0.005)
    pitch = snd.to_pitch(time_step=0.005, pitch_floor=70, pitch_ceiling=500)
    ts = inten.xs(); vals = inten.values[0]; peak = float(np.max(vals))
    loud = []
    for t, v in zip(ts, vals):
        f0 = pitch.get_value_at_time(t)
        loud.append(bool(v > peak - 14 and f0 and not math.isnan(f0)))
    best, cur, start = (0, 0), 0, 0
    for i, v in enumerate(loud):
        if v:
            if cur == 0: start = i
            cur += 1
            if cur > best[1]: best = (start, cur)
        else: cur = 0
    return ts[best[0]], ts[best[0] + best[1] - 1]

def stretch(src, dst):
    y = load(src, SR); snd = parselmouth.Sound(y, sampling_frequency=SR)
    t0, t1 = core(snd)
    # stretch the steady middle of the vowel only (keep the consonant release and the fade-out natural)
    a, b = t0 + (t1 - t0) * 0.25, t1 - (t1 - t0) * 0.15
    k = max(1.0, (TARGET(t1 - t0) - (t1 - t0)) / max(0.02, b - a) + 1)
    man = call(snd, 'To Manipulation', 0.01, 75, 500)
    dt = call('Create DurationTier', 'dur', 0, snd.duration)
    for t, f in [(a - 0.001, 1), (a, k), (b, k), (b + 0.001, 1)]: call(dt, 'Add point', t, f)
    call([man, dt], 'Replace duration tier')
    out = call(man, 'Get resynthesis (overlap-add)')
    wav = dst + '.wav'; out.save(wav, 'WAV')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', wav, '-q:a', '4', dst], check=True); os.remove(wav)
    return k

def dist(p, q): return math.hypot(math.log(p['f1'] / q['f1']), math.log(p['f2'] / q['f2'])) if p['f1'] and q['f1'] and p['f2'] and q['f2'] else 9

def main(pairs):
    rep = []
    for li, h, src_id, ch in pairs:
        src = os.path.join(VOICE, src_id + '.mp3'); dst = os.path.join(VOICE, f'madd-{li:02d}-{h}.mp3')
        s = analyze(src, True); k = stretch(src, dst); l = analyze(dst, True)
        d = dist(s, l)
        row = dict(id=f'madd-{li:02d}-{h}', h=h, ch=ch, src=src_id, k=round(k, 2), short=s, long=l, formant_dist=round(d, 3))
        rep.append(row)
    # the vowel check: each long clip must sound nearest to its own vowel, against the medians of all the long clips
    # (a short clip's formants can be thrown off by the consonant, so the group is the reference)
    V = {'fa': 'a', 'ki': 'i', 'da': 'u'}
    refs = {v: (statistics.median(r['long']['f1'] for r in rep if V[r['h']] == v), statistics.median(r['long']['f2'] for r in rep if V[r['h']] == v)) for v in 'aiu'}
    for r in rep:
        l, s = r['long'], r['short']
        r['heard'] = classify(l['f1'], l['f2'], refs)[0]
        r['ok'] = bool(l['voiced'] >= 0.45 and l['voiced'] >= 2.2 * max(0.05, s['voiced']) and r['heard'] == V[r['h']])
        print(r['id'], r['ch'], 'OK ' if r['ok'] else 'BAD', 'short', s['voiced'], 'long', l['voiced'], 'heard', r['heard'], flush=True)
    json.dump(rep, open(os.path.join(HERE, 'madd-stretch.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(sum(r['ok'] for r in rep), '/', len(rep), 'passed')

if __name__ == '__main__':
    pairs = json.loads(sys.argv[1]) if len(sys.argv) > 1 else json.load(open(os.path.join(HERE, 'madd-sources.json'), encoding='utf-8'))
    main(pairs)
