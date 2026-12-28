# Sippy

A desktop companion that walks onto the screen and reminds you to drink water.
Windows 11 is the only target for now; development happens on Linux.

A character walks in, asks for a sip and counts it. The app has working hours, a
7-day history and streaks, stays quiet in fullscreen, and updates itself.

## Download

Get `Sippy-Setup-<version>.exe` from the
[latest release](https://github.com/shivsh01/sippy/releases/latest). It needs 64-bit
Windows 11, and no administrator rights.

Windows does not know this app yet, so it shows "Windows protected your PC". Choose
**More info**, then **Run anyway**. Only do this if you downloaded it from the release
page above.

No window opens after installing. Look for the water drop near the clock, behind the
**^** arrow. Your settings and history stay on your PC. The app only uses the network
to look for updates on GitHub.

## Set up (Linux)

You need [nvm](https://github.com/nvm-sh/nvm), and Docker to build the installer.

```sh
nvm install   # uses the version in .nvmrc
npm ci
npm run dev:linux
```

`dev:linux` turns off Chromium's sandbox, because Ubuntu 24.04 blocks it for
unpackaged apps. This affects development on Linux only. The first run also
downloads the Electron binary.

## Scripts

| Command             | What it does                                         |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Run with live reload (Windows)                       |
| `npm run dev:linux` | The same, for Linux                                  |
| `npm run typecheck` | Type-check the Node and browser code                 |
| `npm run lint`      | ESLint                                               |
| `npm run format`    | Format with Prettier                                 |
| `npm test`          | Unit tests                                           |
| `npm run test:e2e`  | Build the app and test it with Playwright            |
| `npm run build:win` | Build the installer in `dist/`. Uses Docker on Linux |

## Test on a Windows PC

The PC needs nothing installed.

1. On Linux, run `npm run build:win`.
2. Copy `dist/Sippy-Setup-<version>.exe` to the PC, by USB stick, network share or
   cloud drive.
3. Quit any older copy of the app from its tray icon.
4. Run the installer. The app is unsigned, so Windows may show "Windows protected
   your PC". Choose **More info**, then **Run anyway**. It installs without
   questions and starts the app.
5. No window opens. Look for the water drop near the clock. Windows 11 usually
   hides new icons behind the **^** arrow; drag it onto the taskbar to keep it visible.

Then work through [docs/windows-checklist.md](docs/windows-checklist.md).

To remove the app, use Windows Settings > Apps. Settings and history stay in
`%APPDATA%\Sippy`; delete that folder to remove them too.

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
- `docs/github-workflows`: workflows to copy into `.github/workflows`. See
  [docs/releasing.md](docs/releasing.md).
- `scripts/make-demo-character.py`: renders the demo cat used to test the clip
  player (needs Python, Pillow and ffmpeg).
- `scripts/generate-icons.py`: draws the icons (needs Python and Pillow).
