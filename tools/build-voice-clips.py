"""Build captioned GitHub videos from the classroom's recorded voices.

Requires Python with Pillow, FFmpeg/ffprobe with libx264, and DejaVu Sans/Serif.
Run: python3 tools/build-voice-clips.py --output-dir /tmp/ols-teacher-voice-videos
Add --lesson shadow for the classroom's "Make a shadow appear" activity.
"""

import argparse
import json
from pathlib import Path
import re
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


def shadow_frames(teacher, lesson, duration, directory):
    # Each teacher speaks at a different pace. The cues are measured against
    # their classroom recording, and the words come from the authored lesson.
    timing = json.loads((ROOT / "tools/teacher-shadow-cues.json").read_text())[teacher]
    sentences = re.split(r"(?<=[.!?])\s+", lesson["spoken"].strip())
    times = [0, *timing["changes"], duration]
    if (len(times) != len(sentences) + 1 or abs(duration - timing["duration"]) > 0.2
            or any(start >= end for start, end in zip(times, times[1:]))):
        raise ValueError(f"Check the shadow caption timings against {teacher}'s recording")

    card = Image.new("RGB", (WIDTH, 768), PAPER)
    draw = ImageDraw.Draw(card)
    draw.rectangle((0, 0, WIDTH, 150), fill=INK)
    with Image.open(ROOT / "docs/images/teachers" / (teacher.lower() + ".webp")) as source:
        portrait = ImageOps.fit(source.convert("RGB"), (124, 124))
    mask = Image.new("L", portrait.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 123, 123), radius=18, fill=255)
    card.paste(portrait, (28, 13), mask)
    draw.text((181, 21), f"Early physics with {teacher}", font=ImageFont.truetype("DejaVuSans.ttf", 33),
              fill="#dceacb")
    draw.text((178, 62), lesson["title"], font=ImageFont.truetype("DejaVuSerif.ttf", 54), fill=PAPER)
    with Image.open(ROOT / "docs/images/examples/early-shadows.png") as source:
        diagram = ImageOps.contain(source.convert("RGB"), (WIDTH - 32, 430), Image.Resampling.LANCZOS)
    card.paste(diagram, ((WIDTH - diagram.width) // 2, 162))
    draw.rectangle((0, 604, WIDTH, card.height), fill=INK)
    font = ImageFont.truetype("DejaVuSans.ttf", 43)
    sequence = ["ffconcat version 1.0"]
    for i, sentence in enumerate(sentences):
        frame = card.copy()
        draw = ImageDraw.Draw(frame)
        lines = wrapped_lines(sentence, font, WIDTH - 82)
        if len(lines) > 2:
            raise ValueError(f"The caption needs more space: {sentence}")
        for j, line in enumerate(lines):
            y = 686 + (j - (len(lines) - 1) / 2) * 57
            draw.text((WIDTH / 2, y), line, anchor="mm", font=font, fill="white")
        filename = f"frame-{i}.png"
        frame.save(directory / filename)
        sequence.extend([f"file {filename}", f"duration {times[i+1] - times[i]:.3f}"])
    # Repeat the last image so the concat demuxer honours its duration.
    sequence.append(f"file {filename}")
    manifest = directory / "frames.ffconcat"
    manifest.write_text("\n".join(sequence) + "\n", encoding="utf-8")
    return ["-f", "concat", "-i", manifest]


def render(teacher, greeting, output_dir, lesson=None):
    slug = teacher.lower()
    audio = ROOT / "assets" / "voices" / (slug + ".mp3")
    if lesson:
        audio = ROOT / "assets/early-lesson-voices" / ("physics-1-" + slug + ".mp3")
    duration = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
        text=True,
    ).strip()
    with TemporaryDirectory(dir=output_dir) as directory:
        directory = Path(directory)
        frame = directory / "greeting.png"
        clip = Path(directory) / (slug + ".mp4")
        if lesson:
            images = shadow_frames(teacher, lesson, float(duration), directory)
        else:
            draw_card(teacher, greeting, frame)
            images = ["-loop", "1", "-framerate", "12", "-i", frame]
        subprocess.run([
            "ffmpeg", "-v", "error", "-nostdin", *images, "-i", audio,
            "-map", "0:v:0", "-map", "1:a:0", "-t", duration, "-vf", "fps=12", "-c:v", "libx264", "-preset", "veryfast",
            "-tune", "stillimage", "-crf", "19", "-threads", "2", "-pix_fmt", "yuv420p", "-c:a", "aac",
            "-b:a", "96k", "-movflags", "+faststart", "-metadata", "title=" + teacher + " · Open Lesson Studio", clip,
        ], check=True)
        clip.replace(output_dir / clip.name)


def main():
    teachers = json.loads((ROOT / "teacher-introductions.json").read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--teacher", choices=teachers)
    parser.add_argument("--lesson", choices=["shadow"], help="Build lesson previews instead of greetings.")
    args = parser.parse_args()
    lesson = None
    if args.lesson:
        courses = json.loads((ROOT / "courses/early-science.json").read_text(encoding="utf-8"))
        lesson = next(lesson for course in courses for lesson in course["lessons"] if lesson.get("model") == "shadow")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for teacher in [args.teacher] if args.teacher else teachers:
        render(teacher, teachers[teacher]["hello"], args.output_dir, lesson)
        print("Built " + teacher, flush=True)


if __name__ == "__main__":
    main()
