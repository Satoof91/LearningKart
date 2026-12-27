"""Is the t of every vowelled taa marbuta really said («عَرَبَةٌ» = arabatun, not arabah)? Whisper cannot tell: it writes ة for both.
A phoneme recogniser (facebook/wav2vec2-xlsr-53-espeak-cv-ft, folder in CTC_DIR) scores the clip against the whole sentence twice, with the t and with
h / nothing at that spot. score = log-likelihood(t) - log-likelihood(h); above 0 the t reading fits better.
The third number does the same for the vowel after the t: «ثَلَاثَةٌ» = ...tun against «ثَلَاثَتَ» = ...ta (0 for a fatha).
  VOICE_LINES=... python tools/voice-qa/taa_check.py out.json k/n clip.mp3 ...   (the file name starts with the line id, optionally __take)"""
import os, sys, re, json, glob
import numpy as np, torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mathgames_ar as m
C = dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنهويءأإؤئ', 'b t θ dʒ ħ x d ð r z s ʃ s d t ð ʕ ɣ f q k l m n h w j ʔ ʔ ʔ ʔ ʔ'.split()))
VOW = {'\u064e': ['a'], '\u064f': ['u'], '\u0650': ['i'], '\u064b': ['a', 'n'], '\u064c': ['u', 'n'], '\u064d': ['i', 'n']}
def phones(text):
    """rough phonemes; a vowelled ة becomes a tuple (its word, its vowel phonemes)"""
    out = []; text = re.sub('ة[\u064b-\u0650](?=[.:،؟!])', 'ة', text)   # before a pause h is right
    for wi, w in enumerate(re.sub('[^\u0621-\u0652 ]', ' ', text).split()):
        w = re.sub('^ا[\u064e\u0650\u064f]?ل\u0652?(?=.[\u064b-\u0650]?\u0651)', '' if out else 'أَ', w); w = re.sub('^ال', 'ل' if out else 'أَل', w)
        if out and re.match('ا[\u0650\u064f]?.', w): w = re.sub('^ا[\u0650\u064f]?', '', w)
        i = 0; w0 = len(out)
        while i < len(w):
            c = w[i]; marks = ''; i += 1
            while i < len(w) and w[i] in '\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652': marks += w[i]; i += 1
            v = next((VOW[k] for k in marks if k in VOW), [])
            if c == 'ة':
                if v: out.append((w, v))
                else: out.append('h?')
                continue
            if c in 'اى': 
                if out and out[-1] == 'a': out[-1] = 'aː'
                elif len(out) == w0: out += ['ʔ'] + (v or ['a'])
                continue
            if c == 'آ': out += ['ʔ', 'aː']; continue
            if c == 'و' and not marks and out and out[-1] == 'u': out[-1] = 'uː'; continue
            if c == 'ي' and not marks and out and out[-1] == 'i': out[-1] = 'iː'; continue
            if c in C: out.append(C[c]); out += v
    return [p for p in out if p != 'h?']
def forms(v):
    T = []
    for t in 'td':
        for a in (['a'], []): T += [a + [t] + v, a + [t] + v[:1], a + [t] + v[1:], a + [t]] + ([a + [t, 'uː']] if v == ['u'] else [])
    return T, [['h'], ['a', 'h'], ['a'], [], ['h', 'uː'], ['h', v[0]], ['a', 'h', v[0]], ['aː']]
class Checker:
    def __init__(s):
        from transformers import Wav2Vec2ForCTC
        d = os.environ['CTC_DIR']; s.V = json.load(open(d + '/vocab.json', encoding='utf-8')); s.M = Wav2Vec2ForCTC.from_pretrained(d).eval()
    def lp(s, f):
        x = m.load(f, 16000); x = (x - x.mean()) / x.std()
        with torch.inference_mode(): return s.M(torch.tensor(x)[None]).logits[0].log_softmax(-1)
    def score(s, L, seqs):
        ids = [[s.V[p] for p in q if p in s.V] for q in seqs]; n = torch.tensor([len(q) for q in ids]); T = L.shape[0]
        return -torch.nn.functional.ctc_loss(L[:, None].expand(-1, len(ids), -1), torch.tensor(sum(ids, [])), torch.full((len(ids),), T), n, blank=0, reduction='none')
    def vowel(s, L, seq, i, v):
        if v[0] == 'a': return 0
        say = lambda x: [a + ['t', x] + n for a in (['a'], []) for n in ([], ['n'])]; o = 'uo' if v[0] == 'u' else 'ie'
        a = s.score(L, [seq({i: q}) for q in say(o[0]) + say(o[1]) + say('a') + say('ɛ' if v[0] == 'u' else 'ʌ')]); return round(float(a[:8].max() - a[8:].max()), 1)
    def check(s, f, text):
        L = s.lp(f); P = phones(text); at = [i for i, p in enumerate(P) if isinstance(p, tuple)]; best = {i: ['a', 't'] + P[i][1] for i in at}; res = {}
        def seq(over): return sum([(over.get(i) if i in over else best[i]) if isinstance(p, tuple) else [p] for i, p in enumerate(P)], [])
        for _ in range(2):
            for i in at:
                T, H = forms(P[i][1]); a = s.score(L, [seq({i: q}) for q in T + H]); k = int(a.argmax()); best[i] = (T + H)[k]; res[i] = [P[i][0], round(float(a[:len(T)].max() - a[len(T):].max()), 1), s.vowel(L, seq, i, P[i][1])]
        s.last = sum([best[i] if i in best else [p] for i, p in enumerate(P)], [])   # the phonemes as heard, for the other checks
        return [res[i] for i in at]
if __name__ == '__main__':
    out, part, files = sys.argv[1], sys.argv[2], [f for p in sys.argv[3:] for f in sorted(glob.glob(p))]; k, n = map(int, part.split('/')); torch.set_num_threads(max(1, 8 // n)); c = Checker(); text = {l['id']: l['text'] for l in m.LINES}
    r = {}
    for f in files[k::n]:
        b = os.path.basename(f); i = b[:-4].split('__')[0]; r[b] = c.check(f, text[i]); json.dump(r, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
