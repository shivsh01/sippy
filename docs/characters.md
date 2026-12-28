# Making a video character

A character is four short transparent videos in `assets/characters/default`.
Put your files there, using the names below, and run `npm run build:win`. No code changes.

To try clips without a new build, copy them into
`resources\characters\default` inside the extracted Windows app. They are read
again for every reminder, so the next one uses them.

## The clips

| Name      | File            | Length | Plays                                     |
| --------- | --------------- | ------ | ----------------------------------------- |
| `walkIn`  | `walk-in.webm`  | 2–3 s  | Once                                      |
| `talk`    | `talk.webm`     | 2–3 s  | Twice, while the speech bubble is up      |
| `idle`    | `idle.webm`     | 3–4 s  | On repeat until you answer                |
| `walkOut` | `walk-out.webm` | 2–3 s  | Once. Keep it under 4 s, or it is cut off |

If any clip is missing or damaged, the app shows the blue drop instead.
`celebrate` and `wave` can be listed in the manifest, but nothing plays them yet.

`manifest.json` links names to files. Change it only if you want other file names:

```json
{
  "clips": {
    "walkIn": "walk-in.webm",
    "idle": "idle.webm",
    "talk": "talk.webm",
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
  `talk` and `idle`, and the first frame of `walkOut` should all be the same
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
