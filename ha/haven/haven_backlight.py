#!/usr/bin/env python3
"""Work out the edge colours of a film or video for Haven's TV backlight.

    python3 haven_backlight.py OUT_DIR ROOT [ROOT ...] --file=FILE [--at=SECONDS]

OUT_DIR   where the colours go (/config/www/haven/backlight), read by the TV over /local/.
ROOT      folders the video may be in (/media /share). Anything outside them is refused.
--file    the video, URL-encoded: a full path as Jellyfin knows it, or a path inside the
          first ROOT (Haven's Media screen).
--at      where playback is now, in seconds.

The TV's own video player doesn't let an app see its picture, so the colours are read from the
file here instead. The TV calls this when a film starts and every half minute while it plays.
Each call answers straight away with one line of JSON and leaves a worker running in the
background, which stays a few minutes ahead of playback and ends by itself two minutes after
the last call. OUT_DIR gets colours only, no pictures and no file names, because /local/ needs no
sign-in; notes about the file being played stay in the temporary folder. Finished parts are kept
(about 5 MB for a two-hour film, the last 10 films), so watching something again costs nothing.

Each part covers 20 seconds, 5 samples a second:
  bytes 0-7   "HB", version 1, samples per second, zones along the top, zones down a side, 0, 0
  then per sample 50 zones of R, G, B: top (left to right), right (top to bottom),
  bottom (left to right), left (top to bottom)

- Black bars above and below (or beside) the picture are skipped.
- HDR10 and HLG are brought back to normal colours.
- Runs at low priority. If this machine can't decode a film fast enough (4K on a Raspberry Pi),
  it reads only the key frames: fewer samples, a fraction of the work.

Needs ffmpeg, which is part of Home Assistant. No Python packages.
"""
import argparse
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.parse import unquote

SEG = 20            # seconds per part
FPS = 5             # samples per second
AHEAD = 12          # parts to stay ahead of playback (4 minutes)
TOP, SIDE = 16, 9   # zones along the top (and bottom), and down each side
W, H = 64, 36       # the picture is shrunk to this before its edges are averaged
DEPTH_Y, DEPTH_X = 6, 8     # how deep the edge reaches into it
DARK = 24           # a row that never gets brighter than this belongs to a black bar
IDLE = 120          # the worker ends this long after the last call
KEEP = 10           # films kept
RETRY = 600         # a file that could not be read is tried again after this long
BEFORE = 12         # key frames only: start this much earlier, to have one at the beginning
STATE = os.path.join(tempfile.gettempdir(), "haven_backlight")
HEADER = bytes([0x48, 0x42, 1, FPS, TOP, SIDE, 0, 0])


# ---------------------------------------------------------------- colours

def black_bars(frames):
    """Rows and columns of black around the picture, the same on both sides, over all frames."""
    rows, cols = [0] * H, [0] * W
    stride = W * 3
    for f in frames:
        for y in range(H):
            rows[y] = max(rows[y], max(f[y * stride:(y + 1) * stride]))
        for x in range(W):
            cols[x] = max(cols[x], max(f[x * 3::stride]), max(f[x * 3 + 1::stride]), max(f[x * 3 + 2::stride]))

    def edge(levels):
        n, most = 0, len(levels) // 4
        while n <= most and levels[n] < DARK and levels[-1 - n] < DARK:
            n += 1
        if n > most:
            return 0            # dark right into the picture: a dark scene, not a bar
        return n + 1 if n else 0    # the next row is half bar, half picture
    return edge(cols), edge(rows)


def zones(frame, bars):
    """The 50 edge zones of one 64x36 RGB frame, as a list of 150 averages."""
    bx, by = bars
    x0, y0, w, h = bx, by, W - 2 * bx, H - 2 * by
    stride = W * 3

    def mean(xa, xb, ya, yb):
        n = (xb - xa) * (yb - ya)
        out = []
        for c in range(3):
            s = 0
            for y in range(ya, yb):
                s += sum(frame[y * stride + xa * 3 + c:y * stride + xb * 3:3])
            out.append(s / n)
        return out

    xs = [x0 + z * w // TOP for z in range(TOP + 1)]
    ys = [y0 + z * h // SIDE for z in range(SIDE + 1)]
    out = []
    for z in range(TOP):
        out += mean(xs[z], xs[z + 1], y0, y0 + DEPTH_Y)
    for z in range(SIDE):
        out += mean(x0 + w - DEPTH_X, x0 + w, ys[z], ys[z + 1])
    for z in range(TOP):
        out += mean(xs[z], xs[z + 1], y0 + h - DEPTH_Y, y0 + h)
    for z in range(SIDE):
        out += mean(x0, x0 + DEPTH_X, ys[z], ys[z + 1])
    return out


def hdr_to_sdr(kind):
    """A function that turns averaged HDR values (PQ or HLG, BT.2020) into ordinary sRGB ones."""
    if kind == "pq":
        m1, m2, c1, c2, c3 = 2610 / 16384, 2523 / 32, 3424 / 4096, 2413 / 128, 2392 / 128

        def lin(v):
            p = (v / 255) ** (1 / m2)
            return 10000 * (max(p - c1, 0) / (c2 - c3 * p)) ** (1 / m1) / 203     # 1 = paper white
    else:
        a, b, c = 0.17883277, 0.28466892, 0.55991073

        def lin(v):
            e = v / 255
            s = e * e / 3 if e <= 0.5 else (2.718281828 ** ((e - c) / a) + b) / 12
            return s ** 1.2 * 1000 / 203
    table = [lin(v / 4) for v in range(1021)]

    def back(x):
        x = max(0.0, x)
        x = x / (1 + x / 4)                    # highlights roll off instead of clipping
        x = min(1.0, x * 1.25)
        return 255 * (12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055)

    def convert(vals):
        out = []
        for i in range(0, len(vals), 3):
            r, g, b = (table[int(v * 4)] for v in vals[i:i + 3])
            out += [back(1.6605 * r - 0.5876 * g - 0.0728 * b),
                    back(-0.1246 * r + 1.1329 * g - 0.0083 * b),
                    back(-0.0182 * r - 0.1006 * g + 1.1187 * b)]
        return out
    return convert


def to_bytes(vals):
    return bytes(max(0, min(255, int(v + 0.5))) for v in vals)


# ---------------------------------------------------------------- ffmpeg

def probe(ffmpeg, path):
    """What ffmpeg says about the file: {"video": bool, "hdr": "", "pq" or "hlg", "dv5": bool, "duration"}"""
    p = subprocess.run([ffmpeg, "-hide_banner", "-nostdin", "-i", path], stdin=subprocess.DEVNULL,
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=20)
    text = p.stderr.decode("utf-8", "replace")
    streams = [ln for ln in text.splitlines() if re.search(r"Stream #.*: Video:", ln) and "attached pic" not in ln]
    line = streams[0] if streams else ""
    d = re.search(r"Duration: (\d+):(\d+):(\d+)", text)
    return {"video": bool(line),
            "hdr": "pq" if "smpte2084" in line else "hlg" if "arib-std-b67" in line else "",
            "dv5": bool(re.search(r"DOVI configuration record:.*profile: 5\b", text)),
            "duration": int(d.group(1)) * 3600 + int(d.group(2)) * 60 + int(d.group(3)) if d else 0}


def read_frames(ffmpeg, path, start, keys_only, duration):
    """64x36 RGB frames for one part. Raises RuntimeError when ffmpeg can't read the file."""
    early = min(start, BEFORE) if keys_only else 0
    cmd = [ffmpeg, "-v", "error", "-nostdin", "-threads", str(max(1, (os.cpu_count() or 2) - 1))]
    if keys_only:
        cmd += ["-skip_frame", "nokey"]
    cmd += ["-ss", str(start - early), "-i", path, "-t", str(SEG + early), "-map", "0:V:0", "-an", "-sn", "-dn",
            "-vf", "fps=%d:start_time=0,scale=%d:%d:flags=area,format=rgb24" % (FPS, W, H), "-f", "rawvideo", "-"]
    p = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=180)
    size = W * H * 3
    frames = [p.stdout[i:i + size] for i in range(0, len(p.stdout) - size + 1, size)]
    if not frames and p.returncode:
        raise RuntimeError(p.stderr.decode("utf-8", "replace").strip()[-200:] or "ffmpeg failed")
    if frames and (duration >= start + SEG or keys_only):      # the last frame holds until the part ends
        frames += [frames[-1]] * (early * FPS + SEG * FPS - len(frames))
    frames = frames[early * FPS:][:SEG * FPS]
    return frames


# ---------------------------------------------------------------- files

def write(path, data):
    tmp = path + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, path)


def read_json(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def find(name, roots):
    """The real path of the video if it is a file inside one of the roots, else None."""
    name = unquote(name or "")
    if not name or "\0" in name:
        return None
    path = os.path.realpath(name if name.startswith("/") else os.path.join(roots[0], name))
    for r in roots:
        r = os.path.realpath(r)
        if path.startswith(r.rstrip("/") + "/") and os.path.isfile(path):
            return path
    return None


def tidy(out, keep):
    films = []
    for n in os.listdir(out):
        d = os.path.join(out, n)
        if re.match(r"^[0-9a-f]{16}$", n) and os.path.isdir(d):
            films.append((os.path.getmtime(d), d))
    for _, d in sorted(films, reverse=True)[keep:]:
        shutil.rmtree(d, ignore_errors=True)


# ---------------------------------------------------------------- the worker

def make_part(ffmpeg, folder, info, n):
    slow = os.path.join(STATE, info["id"] + ".keys-only")
    keys_only = os.path.exists(slow)
    t0 = time.time()
    frames = read_frames(ffmpeg, info["path"], n * SEG, keys_only, info["duration"])
    took = time.time() - t0
    if not keys_only and len(frames) > SEG * FPS // 2 and took > SEG * 0.8:
        write(slow, b"")                       # too slow for this machine: key frames from here on
    data = b""
    if frames:
        bars = black_bars(frames)
        convert = hdr_to_sdr(info["hdr"]) if info["hdr"] else None
        last = None
        for f in frames:
            if f != last:
                z = zones(f, bars)
                part, last = to_bytes(convert(z) if convert else z), f
            data += part
    write(os.path.join(folder, "%d.bin" % n), HEADER + data)


def worker(out):
    lock = open(os.path.join(STATE, "lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        return                                 # one is running already and reads the notes
    try:
        os.nice(15)
    except OSError:
        pass
    ffmpeg = shutil.which("ffmpeg")
    fails = 0
    while True:
        # every film being watched (one note per film: there may be two TVs); the one with the
        # fewest parts ready goes first
        busy, job = False, None
        for name in os.listdir(STATE):
            if not name.endswith(".want"):
                continue
            want = read_json(os.path.join(STATE, name))
            if not want or time.time() - want["stamp"] > IDLE:
                continue
            busy = True
            note = os.path.join(STATE, want["id"] + ".json")
            info = read_json(note)
            if not info or info.get("error"):
                continue
            folder = os.path.join(out, want["id"])
            first = max(0, int(want["at"]) // SEG)
            for n in range(first, first + AHEAD):
                if info["duration"] and n * SEG > info["duration"] + SEG:
                    break
                if not os.path.exists(os.path.join(folder, "%d.bin" % n)):
                    if not job or n - first < job[0]:
                        job = (n - first, n, folder, note, info)
                    break
        if not busy:
            return
        if not job:
            time.sleep(0.5)
            continue
        _, part, folder, note, info = job
        try:
            make_part(ffmpeg, folder, info, part)
            fails = 0
        except (RuntimeError, subprocess.SubprocessError, OSError) as e:
            fails += 1
            if fails < 3:                      # a busy disk or a slow start: once more
                time.sleep(1)
                continue
            fails = 0
            if any(n.endswith(".bin") for n in os.listdir(folder)):     # one bad spot in a film that reads
                write(os.path.join(folder, "%d.bin" % part), HEADER)
                continue
            info["error"] = str(e)[:200] or "could not read the video"
            info["when"] = time.time()
            write(note, json.dumps(info).encode())


# ---------------------------------------------------------------- a call from the TV

def answer(**kw):
    print(json.dumps(kw))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("roots", nargs="*")
    ap.add_argument("--file", default="")
    ap.add_argument("--at", type=float, default=0)
    ap.add_argument("--worker", action="store_true")
    args = ap.parse_args()
    if args.worker:
        worker(args.out)
        return
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        answer(ok=False, why="ffmpeg is not available")
        return
    path = find(args.file, args.roots or ["/media"])
    if not path:
        answer(ok=False, why="not a file in " + " or ".join(args.roots or ["/media"]))
        return
    st = os.stat(path)
    fid = hashlib.sha1(("%s|%d|%d" % (path, st.st_size, int(st.st_mtime))).encode("utf-8", "surrogateescape")).hexdigest()[:16]
    folder = os.path.join(args.out, fid)
    note = os.path.join(STATE, fid + ".json")
    os.makedirs(STATE, mode=0o700, exist_ok=True)
    info = read_json(note)
    if not info or (info.get("error") and time.time() - info.get("when", 0) > RETRY):
        try:
            info = probe(ffmpeg, path)
        except (subprocess.SubprocessError, OSError) as e:
            info = {"video": False, "hdr": "", "dv5": False, "duration": 0, "error": str(e)[:200]}
        if not info["video"]:
            info["error"] = "no video in this file"
        elif info["dv5"]:
            info["error"] = "Dolby Vision profile 5 has no ordinary colours to read"
        info.update(path=path, id=fid, when=time.time())
        write(note, json.dumps(info).encode())
    if info.get("error"):
        answer(ok=False, why=info["error"])
        return
    os.makedirs(folder, exist_ok=True)
    os.utime(folder)
    write(os.path.join(STATE, fid + ".want"), json.dumps({"id": fid, "at": max(0, args.at), "stamp": time.time()}).encode())
    tidy(args.out, KEEP)
    for name in os.listdir(STATE):             # notes of films nobody watched for a week
        if time.time() - os.path.getmtime(os.path.join(STATE, name)) > 7 * 86400 and name != "lock":
            os.remove(os.path.join(STATE, name))
    # its own session and no pipes: Home Assistant waits for a command's output to close
    subprocess.Popen([sys.executable, os.path.abspath(__file__), args.out, "--worker"], stdin=subprocess.DEVNULL,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True, close_fds=True)
    answer(ok=True, id=fid, seg=SEG, fps=FPS)


if __name__ == "__main__":
    main()
