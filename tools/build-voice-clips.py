"""Build captioned GitHub greeting videos from the classroom's recorded voices.

Requires Python with Pillow, FFmpeg/ffprobe with libx264, and DejaVu Sans/Serif.
Run: python3 tools/build-voice-clips.py --output-dir /tmp/ols-teacher-voice-videos
"""

import argparse
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont, ImageOps


ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 960, 640
INK, PAPER = "#183c30", "#faf8ec"


def wrapped_lines(text, font, max_width):
    lines = []
    for word in text.split():
        if lines and font.getlength(lines[-1] + " " + word) <= max_width:
            lines[-1] += " " + word
        else:
            lines.append(word)
    return lines


def draw_card(teacher, greeting, destination):
    card = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(card)
    draw.rectangle((0, 0, WIDTH, 277), fill=INK)
    photo_size = 225
    with Image.open(ROOT / "docs" / "images" / "teachers" / (teacher.lower() + ".webp")) as source:
        portrait = ImageOps.fit(source.convert("RGB"), (photo_size, photo_size))
    mask = Image.new("L", portrait.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, photo_size - 1, photo_size - 1), radius=19, fill=255)
    card.paste(portrait, (45, 26), mask)
    draw.text((310, 68), "Open Lesson Studio", font=ImageFont.truetype("DejaVuSans.ttf", 31), fill="#dceacb")
    draw.text((305, 108), teacher, font=ImageFont.truetype("DejaVuSerif.ttf", 83), fill=PAPER)

    # Keep the entire verbatim greeting visible from the first sound to the last.
    # At 375 px display width even the smallest supported caption is over 14 px.
    for size in (43, 41, 39, 37):
        font = ImageFont.truetype("DejaVuSans.ttf", size)
        lines = wrapped_lines(greeting, font, WIDTH - 96)
        spacing = size + 13
        if len(lines) * spacing <= HEIGHT - 315:
            break
    else:
        raise ValueError(f"The greeting for {teacher} needs a longer caption layout")
    y = 280 + (HEIGHT - 280 - spacing * len(lines)) // 2
    for line in lines:
        draw.text((48, y), line, font=font, fill=INK)
        y += spacing
    card.save(destination)


def render(teacher, greeting, output_dir):
    slug = teacher.lower()
    audio = ROOT / "assets" / "voices" / (slug + ".mp3")
    duration = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
        text=True,
    ).strip()
    with TemporaryDirectory(dir=output_dir) as directory:
        frame = Path(directory) / "greeting.png"
        clip = Path(directory) / (slug + ".mp4")
        draw_card(teacher, greeting, frame)
        subprocess.run([
            "ffmpeg", "-v", "error", "-nostdin", "-loop", "1", "-framerate", "12", "-i", frame, "-i", audio,
            "-map", "0:v:0", "-map", "1:a:0", "-t", duration, "-c:v", "libx264", "-preset", "veryfast",
            "-tune", "stillimage", "-crf", "19", "-threads", "2", "-pix_fmt", "yuv420p", "-c:a", "aac",
            "-b:a", "96k", "-movflags", "+faststart", "-metadata", "title=" + teacher + " · Open Lesson Studio", clip,
        ], check=True)
        clip.replace(output_dir / clip.name)


def main():
    teachers = json.loads((ROOT / "teacher-introductions.json").read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--teacher", choices=teachers)
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for teacher in [args.teacher] if args.teacher else teachers:
        render(teacher, teachers[teacher]["hello"], args.output_dir)
        print("Built " + teacher, flush=True)


if __name__ == "__main__":
    main()
