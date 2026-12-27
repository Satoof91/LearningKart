"""Are the ة (t) and the tanween (n) of a clip really said? Uses the phoneme recogniser of taa_check.py (see there; CTC_DIR = its folder).
  VOICE_LINES=lines.json python tools/voice-qa/tanween_check.py out.json k/n clip.mp3 ...   (file name = line id, optionally __take)
Result per clip: taa = [[word, score of t against h, score of the vowel after it]], tanween = [[word, score of -n against no -n]].
Above 0: said. The tanween is left out before a pause, where it is not said."""
import os, sys, re, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import torch, taa_check as t, mathgames_ar as m
PAUSE = '(?=\\s*(?:[.:،؟!]|$))'
def tanween(c, L, text):
    text = re.sub('[\u064c\u064d]' + PAUSE, '', text)
    text = re.sub('\u0627\u064b', '\u064b\u0627', text)          # «لَوْحاً» written with the mark on the alif
    text = re.sub('\u064b\u0627?' + PAUSE, '\u064e\u0627', text); text = re.sub('\u064b\u0627', '\u064b', text)
    out = []
    for k, g in enumerate(re.finditer('[\u064b\u064c\u064d]', text)):
        short = text[:g.start()] + chr(ord(g.group()) + 3) + text[g.end():]; bare = text[:g.start()] + text[g.end():]
        flat = lambda s: sum([['a', 't'] + p[1] if isinstance(p, tuple) else [p] for p in t.phones(s)], [])
        drop = lambda s: sum([['a', 'h'] if isinstance(p, tuple) else [p] for p in t.phones(s)], [])
        a = c.score(L, [flat(text), flat(short), flat(bare), drop(bare)]); w = text[text.rfind(' ', 0, g.start()) + 1:].split()[0]
        out.append([w, round(float(a[0] - a[1:].max()), 1)])
    return out
if __name__ == '__main__':
    out, part, files = sys.argv[1], sys.argv[2], [f for p in sys.argv[3:] for f in sorted(glob.glob(p))]; k, n = map(int, part.split('/')); torch.set_num_threads(max(1, 4 // n)); c = t.Checker(); text = {l['id']: l['text'] for l in m.LINES}; r = {}
    for f in files[k::n]:
        b = os.path.basename(f); s = text[b[:-4].split('__')[0]]; r[b] = dict(taa=c.check(f, s), tanween=tanween(c, c.lp(f), s))
    json.dump(r, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
