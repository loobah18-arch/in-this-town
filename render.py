"""In This Town — a 15-second silent drawn animation, made from scratch.

The whole video is drawn picture-by-picture with Pillow and encoded with
ffmpeg. In GitHub Actions it runs on GitHub's computer only.
No voice, no copied assets, no other project reused.
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

W = int(os.environ.get("W", "720"))
H = int(os.environ.get("H", "1280"))
FPS = int(os.environ.get("FPS", "24"))
SECONDS = float(os.environ.get("SECONDS", "15"))
LIMIT = int(os.environ.get("LIMIT", "0"))  # TEST ONLY: render N frames
OUT = os.environ.get("FRAMES_DIR", "out/frames")

# sky colour keyframes: dawn -> morning -> evening (time of day over the clip)
SKY = [
    (0.00, (255, 183, 140)),   # dawn peach
    (0.35, (135, 206, 235)),   # morning blue
    (0.70, (135, 206, 235)),   # daytime
    (1.00, (255, 140, 120)),   # sunset orange-pink
]


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sky_at(p):
    for i in range(len(SKY) - 1):
        t0, c0 = SKY[i]
        t1, c1 = SKY[i + 1]
        if t0 <= p <= t1:
            return lerp(c0, c1, (p - t0) / max(t1 - t0, 1e-9))
    return SKY[-1][1]


def font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/system/fonts/Roboto-Bold.ttf",
        "/data/user/0/ai.antigem/files/usr/share/fonts/DejaVuSans-Bold.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def person(d, x, ground, phase, shirt, pants=(45, 50, 70), h=92):
    """Simple walking figure: swinging legs, bobbing body."""
    bob = abs(math.sin(phase)) * 4
    hip_y = ground - h * 0.48 - bob
    head_r = h * 0.11
    head_y = hip_y - h * 0.38
    swing = math.sin(phase) * h * 0.16
    d.line([(x, hip_y), (x + swing, ground)], fill=pants, width=max(4, h // 14))
    d.line([(x, hip_y), (x - swing, ground)], fill=pants, width=max(4, h // 14))
    d.line([(x, hip_y), (x, head_y + head_r)], fill=shirt, width=max(6, h // 9))
    d.line([(x, hip_y - h * 0.22), (x + swing * 0.7, hip_y - h * 0.05)],
           fill=shirt, width=max(4, h // 16))
    d.line([(x, hip_y - h * 0.22), (x - swing * 0.7, hip_y - h * 0.05)],
           fill=shirt, width=max(4, h // 16))
    d.ellipse([x - head_r, head_y - head_r, x + head_r, head_y + head_r],
              fill=(245, 205, 165))


def house(d, x, base, w, h, wall, roof, lit=False):
    d.rectangle([x, base - h, x + w, base], fill=wall)
    d.polygon([(x - 12, base - h), (x + w // 2, base - h - h * 0.45), (x + w + 12, base - h)],
              fill=roof)
    win = (255, 214, 110) if lit else (170, 215, 235)
    for wx in (x + w * 0.18, x + w * 0.58):
        d.rectangle([wx, base - h * 0.72, wx + w * 0.24, base - h * 0.42], fill=win)
    d.rectangle([x + w * 0.40, base - h * 0.45, x + w * 0.60, base], fill=(90, 60, 40))


def tree(d, x, base, s=1.0):
    d.rectangle([x - 6 * s, base - 55 * s, x + 6 * s, base], fill=(110, 75, 45))
    for dx, dy, r in ((0, -85, 42), (-30, -65, 30), (30, -65, 30)):
        d.ellipse([x + (dx - r) * s, base + (dy - r) * s, x + (dx + r) * s, base + (dy + r) * s],
                  fill=(70, 160, 80))


CAPTIONS = [
    (0.0, 3.5, "In this town..."),
    (3.5, 7.0, "the baker opens first."),
    (7.0, 11.0, "everyone knows your name."),
    (11.0, 15.1, "and the lights stay on for you."),
]


def caption_at(t):
    for a, b, txt in CAPTIONS:
        if a <= t < b:
            return txt
    return ""


def draw_frame(t):
    p = t / SECONDS
    img = Image.new("RGB", (W, H), sky_at(p))
    d = ImageDraw.Draw(img, "RGBA")
    horizon = int(H * 0.72)
    # sun arcs across the sky
    sx = W * (0.12 + 0.76 * p)
    sy = horizon - math.sin(p * math.pi) * H * 0.42 - 40
    d.ellipse([sx - 42, sy - 42, sx + 42, sy + 42], fill=(255, 220, 90))
    # hills + ground + road
    d.ellipse([-W * 0.3, horizon - 150, W * 0.7, horizon + 90], fill=(150, 200, 150))
    d.ellipse([W * 0.35, horizon - 120, W * 1.3, horizon + 90], fill=(140, 190, 140))
    d.rectangle([0, horizon, W, H], fill=(120, 190, 120))
    d.rectangle([0, horizon + 150, W, horizon + 235], fill=(80, 80, 85))
    for x in range(0, W, 90):  # road dashes drift slowly for motion
        dx = (x - int(t * 18) % 90)
        d.rectangle([dx, horizon + 188, dx + 45, horizon + 197], fill=(250, 240, 180))

    evening = p > 0.78
    house(d, 30, horizon + 10, 150, 170, (250, 235, 210), (190, 80, 60), evening)
    house(d, 205, horizon + 10, 170, 210, (255, 240, 200), (120, 90, 160), evening)
    house(d, 460, horizon + 10, 190, 180, (240, 220, 190), (200, 110, 70), evening)
    tree(d, 415, horizon + 20, 1.1)
    tree(d, 660, horizon + 15, 0.9)

    # bakery shutter opens between 3s and 5s
    if 2.5 < t < 8:
        open_amt = min(1.0, max(0.0, (t - 3.0) / 2.0))
        d.rectangle([225, horizon - 128, 355, horizon - 128 + 58 * (1 - open_amt)],
                    fill=(160, 90, 60))

    # car crosses during the middle of the day
    if 7.0 < t < 11.0:
        cx = W * ((t - 7.0) / 4.0 * 1.25 - 0.12)
        cy = horizon + 205
        d.rounded_rectangle([cx, cy - 42, cx + 130, cy], 10, fill=(220, 60, 60))
        d.rounded_rectangle([cx + 30, cy - 72, cx + 95, cy - 40], 8, fill=(180, 45, 45))
        for wx in (cx + 28, cx + 98):
            d.ellipse([wx - 14, cy - 14, wx + 14, cy + 14], fill=(40, 40, 45))

    # people: baker at dawn, neighbours walking by day, everyone out at dusk
    if t > 3.0:
        person(d, 295, horizon + 95, t * 6, (255, 255, 255), h=80)  # baker, still
    if 4.0 < t < 13.5:
        person(d, 120 + (t * 26) % 520, horizon + 130, t * 7, (70, 140, 220))
    if 6.0 < t < 14.5:
        person(d, W - 110 - (t * 20) % 480, horizon + 120, t * 7 + 2, (240, 120, 90), h=78)
    if t > 11.0:  # evening gathering, waving at the lights
        for i, (x, c) in enumerate(((150, (250, 180, 60)), (360, (90, 200, 120)), (560, (220, 110, 180)))):
            person(d, x, horizon + 125, i * 1.7, c, h=84)

    # street lamps glow in the evening
    if evening:
        for x in (90, 360, 630):
            d.line([(x, horizon + 130), (x, horizon + 30)], fill=(60, 60, 65), width=6)
            d.ellipse([x - 13, horizon + 12, x + 13, horizon + 38], fill=(255, 225, 130))

    # caption bar
    cap = caption_at(t)
    if cap:
        f = font(max(22, W // 20))
        bbox = d.textbbox((0, 0), cap, font=f)
        tw = bbox[2] - bbox[0]
        d.rounded_rectangle([W // 2 - tw // 2 - 24, H - 130, W // 2 + tw // 2 + 24, H - 55],
                            18, fill=(20, 20, 30, 190))
        d.text((W // 2 - tw // 2, H - 112), cap, font=f, fill=(255, 255, 255))
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    total = int(SECONDS * FPS)
    if LIMIT:
        total = min(total, LIMIT)
    for i in range(total):
        draw_frame(i / FPS).save(f"{OUT}/frame_{i:04d}.png")
    print(f"drew {total} frames -> {OUT}")


if __name__ == "__main__":
    main()
