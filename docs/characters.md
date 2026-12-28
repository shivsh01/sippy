# Making a video character

A character is four short transparent videos, plus two optional ones.

**To try your clips:** open the app's settings and choose **Open folder** next to
"Character". Copy the files directly into that folder, not into a folder inside it.
They are used from the next reminder. Updates never touch this folder, which is
`%APPDATA%\Sippy\characters\default`.

**To ship them with the app:** put them in `assets/characters/default` and build
a new version. No code changes. A complete character in the user's own folder wins
over this one.

## The clips

| Name        | File             | Length | Plays                                |
| ----------- | ---------------- | ------ | ------------------------------------ |
| `walkIn`    | `walk-in.webm`   | 2–3 s  | Once                                 |
| `wave`      | `wave.webm`      | 1–2 s  | Optional. Once, after walking in     |
| `talk`      | `talk.webm`      | 2–3 s  | Twice, while the speech bubble is up |
| `idle`      | `idle.webm`      | 3–4 s  | On repeat until you answer           |
| `celebrate` | `celebrate.webm` | 1–2 s  | Optional. Once, after "Drank it"     |
| `walkOut`   | `walk-out.webm`  | 2–3 s  | Once                                 |

`celebrate` and `walkOut` together must stay under 9 seconds, or they are cut off.
If a required clip is missing or damaged, the app shows the drawn water drop. The
settings say which file is missing.

`manifest.json` links names to files. Change it only if you want other file names:

```json
{
  "clips": {
    "walkIn": "walk-in.webm",
    "wave": "wave.webm",
    "talk": "talk.webm",
    "idle": "idle.webm",
    "celebrate": "celebrate.webm",
    "walkOut": "walk-out.webm"
  }
}
```

## Export settings

| Setting    | Value                                                                              |
| ---------- | ---------------------------------------------------------------------------------- |
| Canvas     | 720 × 640 px for every clip. Shown at 360 × 320, so it stays sharp at 200% scaling |
| Frame rate | 30 fps                                                                             |
| Format     | WebM, VP9, with alpha (`yuva420p`), no audio                                       |
| File size  | Aim for under 2 MB per clip                                                        |

## Framing

- **Same camera, lighting and canvas in every clip.** Never crop clips separately.
- **The right edge of the canvas is the edge of the screen**, and the bottom edge
  sits on the taskbar. Keep the feet about 14 px above the bottom.
- **The clip contains the movement.** In `walkIn` the character starts fully
  outside the right edge and walks left to its resting place. `walkOut` is the
  reverse. Moving the character in Blender, not in the app, keeps its feet from sliding.
- **Resting place:** centred about 180 px from the right edge, under the tail of
  the speech bubble.
- **Size:** fill the height. Leave only 20 to 60 px above the head, because the
  bubble sits right on top of the canvas.
- **Matching poses:** the last frame of `walkIn`, the first and last frames of
  `wave`, `talk`, `idle` and `celebrate`, and the first frame of `walkOut` should all be the same
  resting pose. Otherwise the character jumps between clips.

Mixamo: download animations with **In Place** off, or animate the forward movement in Blender.

## From Blender to WebM

1. In Render Properties > Film, turn on **Transparent**.
2. Set the resolution to 720 × 640 and the frame rate to 30.
3. Output a **PNG** sequence with **RGBA** colour, one folder per clip.
4. Encode each folder with ffmpeg (`sudo apt install ffmpeg`):

```sh
ffmpeg -framerate 30 -i walk-in/%04d.png \
  -c:v libvpx-vp9 -pix_fmt yuva420p -b:v 0 -crf 30 -an walk-in.webm
```

A lower `-crf` gives better quality and larger files. 24 to 34 is a sensible range.

To check that a clip is transparent, open it in Chrome: the page background
should show around the character. Many video players show black instead, even
when the file is fine.
