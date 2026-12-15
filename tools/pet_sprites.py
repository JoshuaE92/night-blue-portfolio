"""Commit-pet sprites: 16x16, one-bit, '#' = lit dot.
Add a frame to FRAMES, run `python3 tools/pet_sprites.py`, PNGs land in assets/pet/.
Facing left = mirror in CSS/JS, so only draw facing right."""
from pathlib import Path
from PIL import Image

INK = (34, 40, 30, 255)          # lit LCD dot
OUT = Path(__file__).resolve().parent.parent / "assets" / "pet"

FRAMES = {
    "idle-1": """
................
..#.......#.....
..##.....##.....
..#.#####.#.....
.#.........#....
.#..#...#..#....
.#..#...#..#....
.#....#....#....
.#...#.#...#....
..#.......#.....
..#.......#.....
.#.........#....
.#..#...#..#.##.
.#..#...#..##..#
.#..#...#..#...#
..#########.###.
""",
}

for name, art in FRAMES.items():
    rows = art.split()
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), f"{name} must be 16x16"
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == "#":
                im.putpixel((x, y), INK)
    im.save(OUT / f"{name}.png")
    print("wrote", OUT / f"{name}.png")
