"""나레이션 자막 만들기
  python make_subs.py <작업폴더>   → <작업폴더>/자막.srt, 자막.ass
장면 시작 0.4초 뒤부터 말이 시작되고 durs.json 길이만큼 이어진다 (build_detail 과 같은 규칙).
장면 안에서는 문장(길면 쉼표 단위) 글자 수에 비례해 시간을 나눈다.
성우용으로 한글로 풀어 쓴 영어 약자는 자막에서 다시 영어로 보여 준다.
"""
import json, os, re, sys

BACK = [("이에스지", "ESG"), ("에스피씨", "SPC"), ("피피엠", "PPM"), ("사엠", "4M"), ("큐알", "QR"), ("엠이에스", "MES"), ("아이에이티에프", "IATF"), ("에스큐", "SQ"),
        ("피디에프", "PDF"), ("씨에스브이", "CSV"), ("티비엠", "TBM"), ("에이포", "A4"), ("오케이", "OK"), ("엔지", "NG"),
        ("설비 종합효율", "설비 종합효율(OEE)")]
MAXLEN = 34   # 한 줄 최대 글자


def pieces(text):
    out = []
    for sent in re.split(r"(?<=[.?!])\s+", text.strip()):
        if len(sent) <= MAXLEN * 2:
            out.append(sent); continue
        cur = ""
        for part in re.split(r"(?<=,)\s+", sent):
            if cur and len(cur) + len(part) + 1 > MAXLEN * 2:
                out.append(cur); cur = part
            else:
                cur = (cur + " " + part).strip()
        if cur: out.append(cur)
    return out


def wrap(s):
    if len(s) <= MAXLEN: return s
    mid = len(s) // 2
    sp = [i for i, c in enumerate(s) if c == " "]
    if not sp: return s
    i = min(sp, key=lambda k: abs(k - mid))
    return s[:i] + "\n" + s[i + 1:]


def show(s):
    for a, b in BACK:
        s = s.replace(a, b)
    return s


def ts(t, ass=False):
    h, r = divmod(t, 3600); m, s = divmod(r, 60)
    if ass: return f"{int(h)}:{int(m):02d}:{s:05.2f}"
    return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"


def main(work):
    scenes = json.load(open(os.path.join(work, "scenes.json")))
    durs = json.load(open(os.path.join(work, "durs.json")))
    cues, t0 = [], 0.0
    for sc, d in zip(scenes, durs):
        ps = pieces(sc["text"]); w = [len(p.replace(" ", "")) for p in ps]; tot = sum(w) or 1
        t = t0 + 0.4
        for p, k in zip(ps, w):
            dt = d * k / tot
            cues.append((t, t + dt - 0.05, wrap(show(p).rstrip(".")))); t += dt
        t0 += 0.4 + d + 1.0
    srt = "".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n\n" for i, (a, b, txt) in enumerate(cues))
    open(os.path.join(work, "자막.srt"), "w", encoding="utf-8").write(srt)
    ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 2", "",
           "[V4+ Styles]",
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           "Style: D,NanumSquare,44,&H00FFFFFF,&H00FFFFFF,&H40000000,&H40000000,1,0,0,0,100,100,0,0,3,14,0,2,120,120,48,1", "",
           "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    ass += [f"Dialogue: 0,{ts(a, 1)},{ts(b, 1)},D,,0,0,0,,{txt.replace(chr(10), chr(92) + 'N')}" for a, b, txt in cues]
    open(os.path.join(work, "자막.ass"), "w", encoding="utf-8").write("\n".join(ass) + "\n")
    print("자막", len(cues), "줄")


if __name__ == "__main__":
    main(sys.argv[1])
