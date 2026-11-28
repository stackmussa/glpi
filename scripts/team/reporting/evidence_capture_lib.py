#!/usr/bin/env python3
"""
Evidence Screenshot Helpers:
1. prepend_notepad_banner(raw_png_path, out_png_path):
   Places glpi/screenshot_notepad.png cleanly at the top (0px overlap) above raw_png_path.
2. render_log_to_raw_and_final(header_label, command_line, output_text, raw_out, final_out):
   Draws captured output text onto a dark PNG with Pillow, labels it as a rendered image
   (it is not a terminal screenshot), then prepends the notepad banner.
"""
from __future__ import annotations

import html
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")

REPO_ROOT = Path(__file__).resolve().parents[3]
NOTEPAD_PATH = REPO_ROOT / "screenshot_notepad.png"
BANNER_BG = (32, 32, 32)  # Matches Windows 11 dark Notepad header tone


def prepend_notepad_banner(raw_png_path: Path, out_png_path: Path) -> tuple[int, int]:
    """Place screenshot_notepad.png at top-left above raw_png_path with zero overlap."""
    raw = Image.open(raw_png_path).convert("RGBA")
    notepad = Image.open(NOTEPAD_PATH).convert("RGBA")

    pad_gap = 6
    canvas_w = max(raw.width, notepad.width)
    header_h = notepad.height + pad_gap
    canvas_h = header_h + raw.height

    canvas = Image.new("RGBA", (canvas_w, canvas_h), BANNER_BG + (255,))
    canvas.paste(notepad, (0, 0), notepad)
    canvas.paste(raw, (0, header_h), raw)

    out_png_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.convert("RGB").save(out_png_path, format="PNG", optimize=True)
    return canvas.size


def _load_mono_font(size: int = 16) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\consola.ttf",
        r"C:\Windows\Fonts\lucon.ttf",
        r"C:\Windows\Fonts\cour.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


def render_log_to_raw_and_final(
    header_label: str,
    command_line: str,
    output_text: str,
    raw_out: Path,
    final_out: Path,
    width: int = 1280,
) -> tuple[int, int]:
    """Render genuine command/tool execution output to a crisp console image + notepad top banner."""
    font_header = _load_mono_font(15)
    font_body = _load_mono_font(14)

    lines: list[tuple[str, tuple[int, int, int]]] = [
        ("Image rendered by evidence_capture_lib.py from captured text. Not a terminal screenshot.", (148, 163, 184)),
        (f"Source: {command_line}"[:126], (125, 211, 252)),
        ("-" * 118, (71, 85, 105)),
    ]
    max_chars = 126
    output_text = ANSI_RE.sub("", output_text)
    for raw_line in output_text.rstrip().splitlines():
        if not raw_line:
            lines.append(("", (226, 232, 240)))
            continue
        # Wrap long lines cleanly without hiding data
        while len(raw_line) > max_chars:
            chunk, raw_line = raw_line[:max_chars], raw_line[max_chars:]
            lines.append((chunk, _color_for_line(chunk)))
        lines.append((raw_line, _color_for_line(raw_line)))

    line_h = 20
    top_bar_h = 34
    pad_x, pad_y = 18, 12
    img_h = max(360, top_bar_h + pad_y * 2 + len(lines) * line_h + 8)

    img = Image.new("RGB", (width, img_h), (12, 17, 29))
    draw = ImageDraw.Draw(img)
    draw.rectangle([(0, 0), (width, top_bar_h)], fill=(30, 41, 59))
    draw.text((pad_x, 9), header_label, fill=(248, 250, 252), font=font_header)

    y = top_bar_h + pad_y
    for text, color in lines:
        draw.text((pad_x, y), text, fill=color, font=font_body)
        y += line_h

    raw_out.parent.mkdir(parents=True, exist_ok=True)
    img.save(raw_out, format="PNG", optimize=True)
    return prepend_notepad_banner(raw_out, final_out)


def _color_for_line(line: str) -> tuple[int, int, int]:
    low = line.lower()
    if any(k in low for k in ("fail", "error", "critical", "blocked", "expected failure", "exit_a=1", "exit_b=1")):
        return (248, 113, 113)
    if any(k in low for k in ("ok", "pass", "killed", "success", "200", "201", "exit_c=0")):
        return (134, 239, 172)
    if line.startswith(("===", "---", "[")):
        return (250, 204, 21)
    return (226, 232, 240)
