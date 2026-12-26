"""Does a number that ends in ة at a pause turn round at the end («ثلاثهو» for «ثلاثه»)? The phoneme recogniser of taa_check.py scores every such word of a
clip three ways: flat (a, ah), round (ahu, u, w) and with the t. round - flat above 0: it sounds like «هو». The list of clip texts is assets/voice/lines.json.
  python tools/voice-qa/hoo_check.py out.json k/n clip.mp3 ..."""
import os, sys, re, json, torch
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mathgames_ar as m, taa_check as t
FLAT = [[], ['h'], ['a'], ['a', 'h'], ['ħ'], ['aː']]
ROUND = [['h', 'u'], ['h', 'uː'], ['u'], ['uː'], ['w'], ['h', 'w'], ['h', 'o'], ['o'], ['oː'], ['a', 'h', 'u'], ['a', 'w']]
def check(c, f, text):
    marked = [bool(x) for x in re.findall('ة([\u064b-\u0650]?)', text)]; P = t.phones(re.sub('ة(?![\u064b-\u0650])', 'ة\u064e', re.sub('[.:،؟!]', ' ', text)))
    L = c.lp(f); at = [i for i, p in enumerate(P) if isinstance(p, tuple)]; best = {i: ['t'] + P[i][1] if k else ['h'] for i, k in zip(at, marked)}; res = {}
    def seq(o): return sum([(o[i] if i in o else best[i]) if isinstance(p, tuple) else [p] for i, p in enumerate(P)], [])
    for _ in range(2):
        for i, k in zip(at, marked):
            T = t.forms(P[i][1])[0] + ([] if k else [['t', 'u'], ['t', 'u', 'n'], ['t', 'i'], ['t', 'i', 'n']]); F = FLAT + ROUND + T
            a = c.score(L, [seq({i: q}) for q in F]); fl, ro, ta = [float(x.max()) for x in a.split([len(FLAT), len(ROUND), len(T)])]
            best[i] = F[int(a.argmax())]; res[i] = dict(word=P[i][0].replace('ة\u064e', 'ة'), marked=k, round=round(ro - fl, 1), t=round(ta - max(fl, ro), 1))
    return [res[i] for i in at]
if __name__ == '__main__':
    out, part, files = sys.argv[1], sys.argv[2], sys.argv[3:]; k, n = map(int, part.split('/')); torch.set_num_threads(max(1, 8 // n)); c = t.Checker()
    text = {l['id']: l['text'] for l in json.load(open(os.path.join(m.VOICE, 'lines.json'), encoding='utf-8'))}; r = {}
    for f in files[k::n]:
        i = os.path.basename(f)[:-4]
        if 'ة' not in text.get(i, ''): continue
        x = m.load(f, 16000); r[i] = dict(text=text[i], words=check(c, f, text[i]), end=bool(re.search('ة[.؟!]*$', text[i]) and m.rounded_end(x)))
        json.dump(r, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
