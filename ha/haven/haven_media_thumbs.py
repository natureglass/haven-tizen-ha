#!/usr/bin/env python3
"""Make thumbnails and TV-sized copies of your photos and videos for Haven's Media screen.

    python3 haven_media_thumbs.py MEDIA_DIR --folder=FOLDER [--budget SECONDS]
    python3 haven_media_thumbs.py MEDIA_DIR --all [--budget SECONDS]

MEDIA_DIR   Home Assistant's media folder (/media on Home Assistant OS, "My media").
--folder    one folder inside it, as the TV sends it (URL-encoded, relative to MEDIA_DIR,
            empty for the top). Only that folder, not its subfolders: the TV asks for each
            folder you open, so folders you never browse (camera recordings, say) are left
            alone.
--all       every folder, for preparing everything ahead (run it by hand when you like).

Writes into MEDIA_DIR/.haven, which Home Assistant's media browser hides:
  .haven/t/<path>.jpg   a thumbnail, at most 480 px, for the grid (photos and videos)
  .haven/s/<path>.jpg   a copy at most 1920x1080 for full screen (photos only)
<path> is the file's own path, so the TV finds both without an index.

- Phone rotation (EXIF) is applied, so nothing shows sideways. Location and other metadata
  are not copied. The originals are never modified.
- Thumbnails of a folder are made first, then the full-screen copies, so the grid fills
  quickly. Only new or changed files are processed; copies of deleted files are removed.
- Video thumbnails are a frame one second in, taken with ffmpeg (part of Home Assistant).
- Stops after --budget seconds (default 50: Home Assistant ends shell commands at 60) and
  continues on the next run. Two runs on the same folder don't overlap.

Needs Pillow, which ships with Home Assistant.
"""
import argparse
import hashlib
import os
import shutil
import subprocess
import sys
import time
from urllib.parse import unquote

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("haven_media_thumbs: Pillow is not available in this Python. Run it inside Home Assistant's container.")

THUMB = 480
SCREEN = (1920, 1080)
PHOTOS = (".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif")
VIDEOS = (".mp4", ".m4v", ".mov", ".mkv", ".webm", ".avi", ".3gp", ".mts")
HAVEN = ".haven"
LOCK_SECONDS = 90


def kind(name):
    n = name.lower()
    return "photo" if n.endswith(PHOTOS) else "video" if n.endswith(VIDEOS) else None


def fresh(target, src_mtime):
    try:
        return os.path.getmtime(target) >= src_mtime
    except OSError:
        return False


def save_jpeg(im, out_path, quality):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    tmp = out_path + ".tmp"
    im.save(tmp, "JPEG", quality=quality, optimize=True, progressive=True)
    os.replace(tmp, out_path)


def open_photo(src, size):
    im = Image.open(src)
    im.draft("RGB", (size[0] * 2, size[1] * 2))  # fast JPEG downscale while decoding
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (0, 0, 0))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    return im.convert("RGB")


def photo_thumb(src, out):
    im = open_photo(src, (THUMB, THUMB))
    im.thumbnail((THUMB, THUMB), Image.LANCZOS)
    save_jpeg(im, out, 78)


def photo_screen(src, out):
    im = open_photo(src, SCREEN)
    im.thumbnail(SCREEN, Image.LANCZOS)
    save_jpeg(im, out, 85)


def video_thumb(src, out, ffmpeg):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    tmp = out + ".tmp.jpg"
    for at in ("1", "0"):  # one second in; a shorter clip: its first frame
        try:
            subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", at, "-i", src, "-frames:v", "1",
                            "-vf", "scale='min(%d,iw)':-2" % THUMB, "-q:v", "4", tmp],
                           check=True, timeout=25, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            if os.path.getsize(tmp) > 0:
                os.replace(tmp, out)
                return
        except (subprocess.SubprocessError, OSError):
            pass
    try:
        os.remove(tmp)
    except OSError:
        pass
    raise RuntimeError("ffmpeg could not read a frame")


def safe_folder(media, folder):
    """The folder the TV asked for, inside MEDIA_DIR, or None."""
    rel = unquote(folder or "").strip("/")
    if any(part in ("..", "") or part.startswith(".") for part in rel.split("/")) and rel:
        return None
    path = os.path.realpath(os.path.join(media, rel))
    root = os.path.realpath(media)
    if path != root and not path.startswith(root + os.sep):
        return None
    return path if os.path.isdir(path) else None


def lock(media, key):
    path = os.path.join(media, HAVEN, ".lock-" + hashlib.sha1(key.encode("utf-8")).hexdigest()[:10])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        if time.time() - os.path.getmtime(path) < LOCK_SECONDS:
            return None
    except OSError:
        pass
    with open(path, "w") as f:
        f.write(str(os.getpid()))
    return path


def files_in(folder):
    try:
        names = sorted(os.listdir(folder))
    except OSError:
        return []
    return [n for n in names if not n.startswith(".") and kind(n) and os.path.isfile(os.path.join(folder, n))]


def clean(media, folder):
    """Remove copies whose original is gone (in this folder of .haven/t and .haven/s)."""
    rel = os.path.relpath(folder, media)
    removed = 0
    for sub in ("t", "s"):
        d = os.path.normpath(os.path.join(media, HAVEN, sub, "" if rel == "." else rel))
        try:
            names = os.listdir(d)
        except OSError:
            continue
        for n in names:
            p = os.path.join(d, n)
            if n.endswith(".tmp") or n.endswith(".tmp.jpg"):
                os.remove(p)
            elif n.endswith(".jpg") and os.path.isfile(p) and not os.path.exists(os.path.join(folder, n[:-4])):
                os.remove(p)
                removed += 1
    return removed


def clean_all(media):
    """--all: also drop copies of whole folders that are gone."""
    removed = 0
    for sub in ("t", "s"):
        base = os.path.join(media, HAVEN, sub)
        for root, dirs, files in os.walk(base, topdown=False):
            rel = os.path.relpath(root, base)
            src_dir = media if rel == "." else os.path.join(media, rel)
            for n in files:
                if n.endswith(".jpg") and not os.path.exists(os.path.join(src_dir, n[:-4])):
                    os.remove(os.path.join(root, n))
                    removed += 1
            if root != base and not os.listdir(root):
                os.rmdir(root)
    return removed


def process(media, folders, budget, ffmpeg):
    started = time.time()
    made = {"t": 0, "s": 0}
    failed, left = 0, 0
    jobs = []
    for folder in folders:
        rel = os.path.relpath(folder, media)
        for name in files_in(folder):
            src = os.path.join(folder, name)
            relfile = name if rel == "." else os.path.join(rel, name)
            jobs.append((src, relfile, kind(name)))
    # every thumbnail first, then the full-screen copies
    for step in ("t", "s"):
        for src, relfile, k in jobs:
            if step == "s" and (k != "photo" or src.lower().endswith(".gif")):
                continue  # videos play as they are; a GIF keeps its animation
            if k == "video" and not ffmpeg:
                continue
            out = os.path.join(media, HAVEN, step, relfile + ".jpg")
            try:
                mtime = os.path.getmtime(src)
            except OSError:
                continue
            if fresh(out, mtime):
                continue
            if time.time() - started > budget:
                left += 1
                continue
            try:
                if k == "video":
                    video_thumb(src, out, ffmpeg)
                elif step == "t":
                    photo_thumb(src, out)
                else:
                    photo_screen(src, out)
                made[step] += 1
            except Exception as e:  # unreadable or unsupported: skip it, keep going
                failed += 1
                print(f"haven_media_thumbs: skipped {relfile}: {e}", file=sys.stderr)
    return made, failed, left


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("media")
    ap.add_argument("--folder", default=None)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--budget", type=float, default=50)
    args = ap.parse_args()
    media = os.path.realpath(args.media)
    if not os.path.isdir(media):
        sys.exit(f"haven_media_thumbs: media folder not found: {args.media}")
    if args.all:
        folders = []
        for root, dirs, _ in os.walk(media):
            dirs[:] = sorted(d for d in dirs if not d.startswith("."))
            folders.append(root)
        key = "*all*"
    else:
        one = safe_folder(media, args.folder)
        if one is None:
            sys.exit(f"haven_media_thumbs: not a folder inside {media}: {args.folder!r}")
        folders = [one]
        key = one
    held = lock(media, key)
    if not held:
        print("haven_media_thumbs: already running for this folder")
        return
    try:
        removed = clean_all(media) if args.all else sum(clean(media, f) for f in folders)
        made, failed, left = process(media, folders, args.budget, shutil.which("ffmpeg"))
    finally:
        try:
            os.remove(held)
        except OSError:
            pass
    print(f"haven_media_thumbs: {made['t']} thumbnails, {made['s']} full-screen copies, {removed} removed, {failed} skipped"
          + (f", {left} left for the next run" if left else ""))


if __name__ == "__main__":
    main()
