"""ESG Smart Factory 메뉴별 상세 소개영상 조립
  1) 대본 모으기:  python build_detail.py 모으기 <작업폴더>
       소개영상/여는말.md + 파트01~10/대본.md + 맺는말.md → <작업폴더>/대본.txt (문단 = 장면) + scenes.json
  2) 녹음:          (youtubeshot) xvfb-run -a .supertonic_venv/bin/python -X utf8 <mold_sold>/drawing_tools/narration_f7.py <작업폴더>
  3) 조립:          python build_detail.py 조립 <작업폴더> <결과.mp4>
대본.md 형식 (장면 사이 빈 줄):
  ## 메뉴 › 세부 화면
  그림: a.png, b_m.png      (_m = 휴대폰 화면)
  나레이션 한 문단
"""
import json, os, re, sys
import functools
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_video as bv   # 글꼴 · 휴대폰 틀 · 배경음 · 소리 읽기 · 제목 그리기 재사용

W, H, FPS = bv.W, bv.H, bv.FPS


def parse(md, folder):
    scenes = []
    for block in re.split(r"\n\s*\n(?=##)", open(md, encoding="utf-8").read().strip()):
        lines = [l for l in block.strip().splitlines() if l.strip()]
        if not lines or not lines[0].startswith("##"):
            continue
        title = lines[0].lstrip("#").strip()
        pics, body = [], []
        for l in lines[1:]:
            if l.startswith("그림:"):
                pics = [os.path.join(folder, p.strip()) for p in l[3:].split(",") if p.strip()]
            elif not l.startswith(("<!--", "자막:", ">")):
                body.append(l.strip())
        text = " ".join(body).strip()
        if text:
            scenes.append({"title": title, "pics": pics, "text": text})
    return scenes


def gather(work):
    os.makedirs(work, exist_ok=True)
    order = ["여는말.md"] + [f"파트{i:02d}/대본.md" for i in range(1, 11)] + ["맺는말.md"]
    scenes = []
    for o in order:
        p = os.path.join(HERE, o)
        if not os.path.exists(p):
            print("없음:", o); continue
        s = parse(p, os.path.dirname(p)); scenes += s
        print(f"{o}: 장면 {len(s)}")
    json.dump(scenes, open(os.path.join(work, "scenes.json"), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(work, "대본.txt"), "w", encoding="utf-8").write("\n\n".join(s["text"] for s in scenes) + "\n")
    print("전체 장면", len(scenes), "· 글자", sum(len(s["text"]) for s in scenes))


@functools.lru_cache(maxsize=8)
def _img(p):
    return Image.open(p).convert("RGB")


@functools.lru_cache(maxsize=8)
def _blur_bg(p):
    im = _img(p)
    if im.width < im.height:     # 휴대폰 그림이면 크게 키워 흐리게
        im = im.resize((W, int(im.height * W / im.width))).crop((0, 0, W, H))
    bg = im.resize((W, H)).filter(ImageFilter.GaussianBlur(18))
    return Image.blend(bg, Image.new("RGB", (W, H), bv.BG), 0.6)


@functools.lru_cache(maxsize=8)
def _phone(p, h):
    return bv.phone(_img(p), h)


def frame(pic, t, dur, bgpic):
    k = 1.0 + 0.05 * (t / max(dur, 0.1))
    if pic is None:
        return bv.title_card(_blur_bg(bgpic), False)
    if pic.endswith("_m.png"):
        canvas = _blur_bg(bgpic if bgpic else pic).copy()
        o = _phone(pic, 980)
        ph = int(o.height * (0.98 + 0.03 * t / max(dur, 0.1))); pw = int(o.width * ph / o.height)
        o = o.resize((pw, ph), Image.BILINEAR)
        canvas.paste(o, ((W - pw) // 2, (H - ph) // 2 + 30), o)
        return canvas
    im = _img(pic)
    if (im.width, im.height) != (W, H):
        im = im.resize((W, int(im.height * W / im.width)))
        if im.height < H:
            c = Image.new("RGB", (W, H), bv.BG); c.paste(im, (0, (H - im.height) // 2)); im = c
        im = im.crop((0, 0, W, H))
    bw, bh = int(W * k), int(H * k)
    im = im.resize((bw, bh), Image.BILINEAR)
    x = int((bw - W) * 0.5); y = int((bh - H) * 0.15)
    return im.crop((x, y, x + W, y + H))


def _scene_pics(sc, lastpc):
    pics = [p for p in sc["pics"] if os.path.exists(p)] or [None]
    pcs = [p for p in pics if p and not p.endswith("_m.png")]
    bgpic = pcs[0] if pcs else (lastpc or next((p for p in pics if p), None))
    return pics, bgpic, (pcs[-1] if pcs else lastpc)


def _render(sc, L, pics, bgpic, fi, prev):
    per = L / len(pics); t = fi / FPS; k = min(int(t // per), len(pics) - 1); tl = t - k * per
    img = frame(pics[k], tl, per, bgpic)
    if k + 1 < len(pics) and per - tl < 0.5:
        img = Image.blend(img, frame(pics[k + 1], 0, per, bgpic), 1 - (per - tl) / 0.5)
    if pics[k] is not None:
        img = bv.title_overlay(img, sc["title"], min(1.0, t / 0.5))
    if fi < 12 and prev is not None:
        img = Image.blend(prev, img, (fi + 1) / 12)
    return img


def _chunk(args):
    """장면 a~b-1 을 영상 조각 하나로 (소리 없음)"""
    import subprocess
    work, a, b, seg = args
    scenes = json.load(open(os.path.join(work, "scenes.json")))
    lens = [0.4 + d + 1.0 for d in json.load(open(os.path.join(work, "durs.json")))]
    infos, lastpc = [], None
    for sc in scenes:
        pics, bg, lastpc = _scene_pics(sc, lastpc); infos.append((pics, bg))
    prev = None
    if a > 0:   # 앞 장면의 마지막 모습 (장면 사이 섞기용)
        n = int(round(lens[a - 1] * FPS)); pics, bg = infos[a - 1]
        prev = _render(scenes[a - 1], lens[a - 1], pics, bg, n - 1, None)
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-threads", "1", seg], stdin=subprocess.PIPE)
    for si in range(a, b):
        pics, bg = infos[si]; n = int(round(lens[si] * FPS)); last = None
        for fi in range(n):
            img = _render(scenes[si], lens[si], pics, bg, fi, prev)
            ff.stdin.write(img.tobytes()); last = img
        prev = last
        print(f"장면 {si + 1}/{len(scenes)} {scenes[si]['title']}", flush=True)
    ff.stdin.close(); ff.wait()
    return seg


MUSIC = 0.0   # 배경음 크기 (0 = 배경음 없음, 사용자 요청으로 끔)


def mix_audio(work):
    import numpy as np, wave
    durs = json.load(open(os.path.join(work, "durs.json")))
    lens = [0.4 + d + 1.0 for d in durs]; total = sum(lens)
    SR = bv.SR
    voice = np.zeros(int(total * SR) + SR, np.float32); speak = np.zeros_like(voice); t0 = 0.0
    for i, L in enumerate(lens):
        a = bv.read_wav(os.path.join(work, "narr", f"n{i + 1:02d}.wav"))
        s = int((t0 + 0.4) * SR); voice[s:s + len(a)] += a; speak[s:s + len(a)] = 1; t0 += L
    mix = voice
    if MUSIC > 0:
        music = bv.pad_music(len(voice) / SR)[:len(voice)]
        duck = np.convolve(speak, np.ones(int(0.4 * SR)) / int(0.4 * SR), "same")
        mix = voice + music * MUSIC * (1 - 0.15 * duck)
    fade = int(2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    aud = os.path.join(work, "_mix.wav")
    with wave.open(aud, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return aud


def assemble(work, out, jobs=4):
    import subprocess
    from multiprocessing import Pool
    scenes = json.load(open(os.path.join(work, "scenes.json")))
    durs = json.load(open(os.path.join(work, "durs.json")))
    assert len(scenes) == len(durs), (len(scenes), len(durs))
    lens = [0.4 + d + 1.0 for d in durs]; total = sum(lens)
    aud = mix_audio(work)
    # 장면을 길이가 비슷한 조각으로 나눠 동시에 만든다
    nseg = max(1, jobs * 3); cut = [0]; acc = 0.0
    for i, L in enumerate(lens):
        acc += L
        if acc >= total * len(cut) / nseg and i + 1 < len(lens): cut.append(i + 1)
    cut.append(len(lens))
    segdir = os.path.join(work, "_seg"); os.makedirs(segdir, exist_ok=True)
    tasks = [(work, cut[i], cut[i + 1], os.path.join(segdir, f"s{i:03d}.mp4")) for i in range(len(cut) - 1) if cut[i] < cut[i + 1]]
    with Pool(jobs) as pool:
        segs = pool.map(_chunk, tasks, chunksize=1)
    lst = os.path.join(segdir, "list.txt")
    open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-i", aud,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", out], check=True)
    print("완성", out, f"{total:.1f}초 ({total / 60:.1f}분)")


if __name__ == "__main__":
    if sys.argv[1] == "소리":      # 소리만 다시 만들기
        print(mix_audio(sys.argv[2]))
    elif sys.argv[1] == "모으기":
        gather(sys.argv[2])
    else:
        assemble(sys.argv[2], sys.argv[3])
