"""Short English words that Kokoro mumbles when they stand alone: say «This one is: cup!» and keep the last word.
  KOKORO_DIR=... python english_kokoro_words.py en-word-09-say cup [speed]   -> assets/voice/<id>.mp3
Used for en-word-09-say, en-vword-fish, en-number-06, en-word-17-say; en-word-17-blend is «B, U, N.» + that «bun»,
en-vowel-chant is the five letters made this way with a short pause between them."""
import os, sys
import numpy as np
import english_kokoro as e

def split(x, gap=.12):
    w = int(.01 * e.SR); a = [np.abs(x[i:i + w]).max() > .02 for i in range(0, len(x) - w, w)]; seg = []; st = None; q = 0
    for i, v in enumerate(a):
        if v: st = i if st is None else st; q = 0
        elif st is not None:
            q += 1
            if q * .01 >= gap: seg.append((st, i - q + 1)); st = None; q = 0
    if st is not None: seg.append((st, len(a)))
    return [x[max(0, s - 4) * w:(n + 6) * w] for s, n in seg]

def word(k, w, speed=1.0): return split(e.say(k, f'This one is: {w}!', speed))[-1]

if __name__ == '__main__':
    k = e.engine(); e.encode(e.trim(word(k, sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 1.0)), os.path.join(e.OUT, sys.argv[1] + '.mp3'))
