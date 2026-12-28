# Sippy

A desktop companion that walks onto the screen and reminds you to drink water.
"Sippy" is a working title, set in `src/shared/app-config.ts`. Windows 11 is the
only target for now; development happens on Linux.

**Status:** milestone 4. A character walks in, asks for a sip and counts it. It has
settings, working hours, a 7-day history and streaks, stays quiet in fullscreen,
and can be dragged to any monitor. The installer comes next.

## Set up (Linux)

You need [nvm](https://github.com/nvm-sh/nvm).

```sh
nvm install   # uses the version in .nvmrc
npm ci
npm run dev:linux
```

`dev:linux` turns off Chromium's sandbox, because Ubuntu 24.04 blocks it for
unpackaged apps. This affects development on Linux only. The first run also
downloads the Electron binary.

## Scripts

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Run with live reload (Windows)            |
| `npm run dev:linux` | The same, for Linux                       |
| `npm run typecheck` | Type-check the Node and browser code      |
| `npm run lint`      | ESLint                                    |
| `npm run format`    | Format with Prettier                      |
| `npm test`          | Unit tests                                |
| `npm run test:e2e`  | Build the app and test it with Playwright |
| `npm run build:win` | Build `dist/<name>-<version>-win-x64.zip` |

## Test on a Windows PC

The PC needs nothing installed.

1. On Linux, run `npm run build:win`.
2. Copy the zip from `dist/` to the PC, by USB stick, network share or cloud drive.
3. Right-click the zip, choose **Extract All**, and open the extracted folder.
   Don't run the app from inside the zip.
4. Double-click `Sippy.exe`. The app is unsigned, so Windows may show
   "Windows protected your PC". Choose **More info**, then **Run anyway**.
5. No window opens. Look for the water drop near the clock. Windows 11 usually
   hides new icons behind the **^** arrow; drag it onto the taskbar to keep it visible.

To remove it, quit from the tray, then delete the extracted folder and
`%APPDATA%\Sippy`.

Then work through [docs/windows-checklist.md](docs/windows-checklist.md).

## Test on Linux

`npm run dev:linux -- -- --interval-seconds=20` shows a reminder every 20 seconds.
Linux cannot pass clicks through the empty part of the window, so there the whole
window blocks clicks. Fullscreen detection and "Start with Windows" are Windows only.

Settings and history are stored in `config.json`, in `%APPDATA%\Sippy` on Windows
and `~/.config/Sippy-dev` during development.

## Layout

- `src/main`: main process. OS-specific code belongs in `src/main/platform`.
- `src/preload`: the typed bridge between the main process and pages.
- `src/renderer`: React pages, one folder for the character and one for the settings.
- `src/shared`: types and constants used by all of them.
- `assets/characters/<id>`: a character's clips and its `manifest.json`. See
  [docs/characters.md](docs/characters.md).
- `scripts/make-demo-character.py`: renders the demo cat used to test the clip
  player (needs Python, Pillow and ffmpeg).
- `scripts/generate-icons.py`: draws the icons (needs Python and Pillow).
