"""ESG Smart Factory 소개영상 조립 (자막 없음 · 장면 제목 · 잔잔한 패드 배경음 · 성우 F7)
사용: python build_video.py <작업폴더> <결과.mp4>
  작업폴더: narr/n01.wav … + durs.json (mold_sold narration_f7.py 결과), sm/<이름>.png (PC 1920x1080), mob/<이름>.png (휴대폰 1170x2532)
장면 길이 = 0.4 + 문단 길이 + 1.0 초 (mold_sold 방식)
"""
import functools, json, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS, SR = 1920, 1080, 25, 44100
FONT_B = "/usr/share/fonts/truetype/nanum/NanumSquareB.ttf"
FONT_R = "/usr/share/fonts/truetype/nanum/NanumSquareR.ttf"
BG = (14, 22, 36)
ACCENT = (240, 180, 70)

# (장면 제목, [(종류, 이름), …])  종류: pc · mob · both(PC+휴대폰) · title(제목 화면)
SCENES = [
    ("ESG Smart Factory", [("title", "01_홈")]),
    ("전체 공정 흐름 — 공정흐름 일일체크", [("both", "09d_공정흐름")]),
    ("① 소재 — 입고 · 수입검사", [("pc", "12d_소재"), ("pc", "12a_수입검사")]),
    ("② 생산계획 — 일일 생산일보", [("pc", "03a_생산일보")]),
    ("③ 생산 — 실시간 생산현황", [("both", "02_생산현황")]),
    ("③ 생산 — 트윈팩토리", [("pc", "04_트윈팩토리")]),
    ("③ 생산 — 금형 위치 · 금형 일상점검", [("both", "14a_금형위치"), ("mob", "09b_금형일상점검")]),
    ("③ 생산 — 재가동 이력 · 설비 종합효율", [("pc", "03c_재가동"), ("pc", "03b_OEE")]),
    ("④ 검사 — 실시간 공정능력", [("pc", "05b_실시간공정능력")]),
    ("④ 검사 — SPC 관리도 · 공정능력", [("pc", "05c_SPC")]),
    ("④ 검사 — 외관 불량 · 치수 추이", [("both", "05a_외관검사"), ("pc", "13a_치수추이")]),
    ("④ 검사 — 검사완료 식별표", [("both", "12c_식별표")]),
    ("⑤ 재고 — 잔량 혼입 방지", [("mob", "12e_잔량")]),
    ("⑥ 출하 — 생산일자 LOT 추적", [("both", "12b_출하SBC")]),
    ("품질시스템 — 일상점검 종합 · 공정점검", [("pc", "09a_일상점검종합"), ("mob", "11a_공정점검")]),
    ("품질시스템 — 측정실 온습도", [("pc", "09c_온습도")]),
    ("품질시스템 — 설비 예방보전 · 검교정", [("pc", "10a_설비정기점검"), ("pc", "10b_검교정")]),
    ("품질시스템 — 5대 표준류 · 4M 변경", [("pc", "10c_5대표준류"), ("pc", "11b_4M")]),
    ("품질시스템 — 특별불량 보고서", [("pc", "13b_특별불량")]),
    ("품질시스템 — KPI · SQ 증빙 맵 · IATF", [("pc", "06_KPI"), ("pc", "07_SQ증빙맵"), ("pc", "08_IATF")]),
    ("개선활동 — 주간 회의 · 개선과제", [("pc", "15a_주간회의"), ("pc", "15b_개선과제")]),
    ("소통 — 전자열람 · 수정요청 게시판", [("pc", "16b_전자열람"), ("pc", "16_게시판")]),
    ("ESG Smart Factory", [("title", "01_홈")]),
]


def font(path, size):
    return ImageFont.truetype(path, size)


@functools.lru_cache(maxsize=64)
def load(work, kind, name):
    p = os.path.join(work, "mob" if kind == "mob" else "sm", name + ".png")
    return Image.open(p).convert("RGB")


@functools.lru_cache(maxsize=64)
def phone_of(work, name, h):
    return phone(load(work, "mob", name), h)


def phone(img, h):
    """휴대폰 틀 안에 화면을 넣은 그림 (높이 h)"""
    sw = int(img.width * (h - 40) / img.height)
    scr = img.resize((sw, h - 40), Image.LANCZOS)
    fr = Image.new("RGBA", (sw + 40, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle([0, 0, sw + 39, h - 1], radius=48, fill=(20, 20, 24, 255), outline=(90, 95, 110, 255), width=3)
    m = Image.new("L", scr.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, sw - 1, h - 41], radius=30, fill=255)
    fr.paste(scr, (20, 20), m)
    return fr


@functools.lru_cache(maxsize=64)
def base_layer(work, kind, name):
    """장면 바탕 그림 (확대·이동 전, 조금 크게)"""
    if kind == "pc":
        return load(work, "pc", name), None
    pcimg = load(work, "pc", name) if os.path.exists(os.path.join(work, "sm", name + ".png")) else load(work, "pc", "01_홈")
    bg = pcimg.resize((W, H)).filter(ImageFilter.GaussianBlur(18))
    bg = Image.blend(bg, Image.new("RGB", (W, H), BG), 0.55)
    if kind == "mob":
        return bg, [(phone_of(work, name, 960), "center")]
    if kind == "both":
        return bg, [(pcimg, "left"), (phone_of(work, name, 900), "right")]
    return bg, []   # title


def compose(work, kind, name, t, dur):
    """t 초의 한 장면 그림"""
    base, items = base_layer(work, kind, name)
    k = 1.0 + 0.05 * (t / max(dur, 0.1))           # 천천히 확대
    if kind == "pc":
        bw, bh = int(W * k), int(H * k)
        im = base.resize((bw, bh), Image.BILINEAR)
        x = int((bw - W) * 0.5); y = int((bh - H) * 0.15)
        return im.crop((x, y, x + W, y + H))
    canvas = base.copy()  # 캐시된 바탕은 건드리지 않음
    for obj, where in items:
        if where == "left":
            pw = int(1180 * k); ph = int(pw * 9 / 16)
            sh = obj.resize((pw, ph), Image.BILINEAR)
            px, py = 70, (H - ph) // 2 + 20
            ImageDraw.Draw(canvas).rounded_rectangle([px - 6, py - 6, px + pw + 6, py + ph + 6], radius=12, fill=(40, 48, 64))
            canvas.paste(sh, (px, py))
        else:
            ph_ = int(obj.height * (0.98 + 0.03 * t / max(dur, 0.1)))
            pw_ = int(obj.width * ph_ / obj.height)
            o = obj.resize((pw_, ph_), Image.BILINEAR)
            px = (W - pw_) // 2 if where == "center" else W - pw_ - 90
            canvas.paste(o, (px, (H - ph_) // 2 + 30), o)
    return canvas


def title_overlay(img, title, alpha):
    if alpha <= 0:
        return img
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    f = font(FONT_B, 34)
    tw = d.textlength(title, font=f)
    d.rounded_rectangle([40, 34, 40 + tw + 56, 34 + 70], radius=14, fill=(10, 18, 32, int(215 * alpha)))
    d.rectangle([40, 34, 48, 104], fill=ACCENT + (int(255 * alpha),))
    d.text((70, 50), title, font=f, fill=(255, 255, 255, int(255 * alpha)))
    return Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")


@functools.lru_cache(maxsize=4)
def _card(last):
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rectangle([0, 0, W, H], fill=(8, 14, 26, 120))
    f1, f2 = font(FONT_B, 96), font(FONT_R, 40)
    t1 = "ESG Smart Factory"
    t2 = "소재에서 출하까지 · 페이퍼리스 통합관리" if not last else "종이 없는 현장, 데이터로 일하는 공장"
    d.text(((W - d.textlength(t1, font=f1)) / 2, 400), t1, font=f1, fill=ACCENT)
    d.text(((W - d.textlength(t2, font=f2)) / 2, 540), t2, font=f2, fill=(230, 236, 245))
    return ov


def title_card(img, last):
    return Image.alpha_composite(img.convert("RGBA"), _card(last)).convert("RGB")


def pad_music(total, seed=7):
    """잔잔한 패드 (화음 4개를 천천히 바꿈)"""
    n = int(total * SR); t = np.arange(n) / SR
    chords = [[220.0, 277.18, 329.63, 440.0], [196.0, 246.94, 293.66, 392.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 329.63, 392.0]]
    out = np.zeros(n, np.float32); seg = 8.0
    for i in range(int(total / seg) + 2):
        c = chords[i % 4]; s0 = i * seg - 2.0
        a = int(max(0, s0) * SR); b = int(min(total, s0 + seg + 4.0) * SR)
        if b <= a:
            continue
        tt = t[a:b] - s0
        env = np.clip(np.minimum(tt / 2.5, (seg + 4.0 - tt) / 2.5), 0, 1)
        for j, fq in enumerate(c):
            out[a:b] += (np.sin(2 * np.pi * fq * tt + j) + 0.3 * np.sin(2 * np.pi * fq * 2.003 * tt)) * env * 0.12
    out = np.convolve(out, np.ones(40) / 40, "same")
    return out / (np.abs(out).max() + 1e-9)


def read_wav(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels(); sw = w.getsampwidth()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16 if sw == 2 else np.int32).astype(np.float32)
    a /= 32768.0 if sw == 2 else 2147483648.0
    if ch > 1:
        a = a.reshape(-1, ch).mean(1)
    if sr != SR:
        a = np.interp(np.linspace(0, len(a) - 1, int(len(a) * SR / sr)), np.arange(len(a)), a).astype(np.float32)
    return a


def main(work, out):
    durs = json.load(open(os.path.join(work, "durs.json")))
    assert len(durs) == len(SCENES), (len(durs), len(SCENES))
    lens = [0.4 + d + 1.0 for d in durs]
    total = sum(lens)
    # 소리
    voice = np.zeros(int(total * SR) + SR, np.float32); speak = np.zeros_like(voice)
    t0 = 0.0
    for i, L in enumerate(lens):
        a = read_wav(os.path.join(work, "narr", f"n{i + 1:02d}.wav"))
        s = int((t0 + 0.4) * SR); voice[s:s + len(a)] += a; speak[s:s + len(a)] = 1
        t0 += L
    music = pad_music(len(voice) / SR)[:len(voice)]
    duck = np.convolve(speak, np.ones(int(0.4 * SR)) / int(0.4 * SR), "same")
    mix = voice + music * 0.35 * (1 - 0.15 * duck) * 0.5
    fade = int(2 * SR); mix[-fade:] *= np.linspace(1, 0, fade); mix[:int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
    mix = np.clip(mix / max(1.0, np.abs(mix).max() / 0.95), -1, 1)
    aud = os.path.join(work, "_mix.wav")
    with wave.open(aud, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
    # 그림
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", aud, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                           "-shortest", out], stdin=subprocess.PIPE)
    prev = None
    for si, ((title, shots), L) in enumerate(zip(SCENES, lens)):
        per = L / len(shots); nfr = int(round(L * FPS))
        print(f"장면 {si + 1}/{len(SCENES)} {title} {L:.1f}초", flush=True)
        for fi in range(nfr):
            t = fi / FPS; k = min(int(t // per), len(shots) - 1); kind, name = shots[k]; tl = t - k * per
            if kind == "title":
                img = title_card(compose(work, "title", name, tl, per), si == len(SCENES) - 1)
            else:
                img = compose(work, kind, name, tl, per)
                if k + 1 < len(shots) and per - tl < 0.5:      # 같은 장면 안 그림 바꿈: 짧게 섞기
                    nk, nn = shots[k + 1]
                    img = Image.blend(img, compose(work, nk, nn, 0, per), 1 - (per - tl) / 0.5)
                img = title_overlay(img, title, min(1.0, t / 0.5))
            if fi < 12 and prev is not None:                     # 장면 바뀔 때 0.5초 섞기
                img = Image.blend(prev, img, (fi + 1) / 12)
            ff.stdin.write(img.tobytes())
            last = img
        prev = last
    ff.stdin.close(); ff.wait()
    print("완성", out, f"{total:.1f}초")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
