from pathlib import Path
from PIL import Image

SOURCE = Path("/home/ubuntu/webdev-static-assets/CampAssistLogo.png")
RES = Path("/home/ubuntu/copy-of-campassist/android/app/src/main/res")

LEGACY_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

FOREGROUND_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}

def make_square(image: Image.Image, size: int, inset_ratio: float) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (247, 246, 242, 0))
    inset = round(size * inset_ratio)
    available = size - 2 * inset
    scale = min(available / image.width, available / image.height)
    resized = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)
    offset = ((size - resized.width) // 2, (size - resized.height) // 2)
    canvas.alpha_composite(resized, offset)
    return canvas

def write_icons() -> None:
    if not SOURCE.exists():
        raise FileNotFoundError(f"Missing supplied logo: {SOURCE}")
    source = Image.open(SOURCE).convert("RGBA")
    for directory, size in LEGACY_SIZES.items():
        target = RES / directory
        target.mkdir(parents=True, exist_ok=True)
        icon = make_square(source, size, 0.035)
        icon.save(target / "ic_launcher.png", "PNG", optimize=True)
        icon.save(target / "ic_launcher_round.png", "PNG", optimize=True)
    for directory, size in FOREGROUND_SIZES.items():
        target = RES / directory
        target.mkdir(parents=True, exist_ok=True)
        make_square(source, size, 0.17).save(target / "ic_launcher_foreground.png", "PNG", optimize=True)

if __name__ == "__main__":
    write_icons()

