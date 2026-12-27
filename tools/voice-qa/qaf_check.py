"""Is every ق a real q, not a dialect g (or k, dj, gh, nothing)? Same phoneme recogniser as taa_check.py (see there; CTC_DIR = its folder).
[word, dialect, depth, there]:
  dialect = best(q, k) - best(ɡ, dʒ, ɣ): under 0 the ق is said as a dialect g. This is the score that decides.
  depth   = q - k: a hint only; the recogniser hears many good ق as k (Tala's approved clips too).
  there   = best(q, k) - nothing.
  VOICE_LINES=lines.json python tools/voice-qa/qaf_check.py out.json k/n clip.mp3 ...   (file name = line id, optionally __take)"""
import os, sys, re, json, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import torch, taa_check as t, mathgames_ar as m
OTHER = ['ɡ', 'k', 'dʒ', 'ɣ', None]
def qaf(c, L, text):
    """call after c.check(f, text): it uses the phonemes that check settled on. """
    P = c.last; words = [w for w in re.sub('[^\u0621-\u0652 ]', ' ', text).split() for _ in range(w.count("ق"))]; out = []
    at = [i for i, p in enumerate(P) if p == 'q']
    for j, i in enumerate(at):
        a = c.score(L, [P] + [P[:i] + ([o] if o else []) + P[i + 1:] for o in OTHER]).tolist(); G, K, J, X, N = a[1:]
        out.append([words[j] if j < len(words) else '?', round(max(a[0], K) - max(G, J, X), 1), round(a[0] - K, 1), round(max(a[0], K) - N, 1)])
    return out
if __name__ == '__main__':
    out, part, files = sys.argv[1], sys.argv[2], [f for p in sys.argv[3:] for f in sorted(glob.glob(p))]; k, n = map(int, part.split('/')); torch.set_num_threads(max(1, 4 // n)); c = t.Checker(); text = {l['id']: l['text'] for l in m.LINES}; r = {}
    for f in files[k::n]:
        b = os.path.basename(f); s = text[b[:-4].split('__')[0]]; taa = c.check(f, s); r[b] = dict(taa=taa, qaf=qaf(c, c.lp(f), s))
    json.dump(r, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
