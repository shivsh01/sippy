# Sippy

A desktop companion that walks onto the screen and reminds you to drink water.
"Sippy" is a working title, set in `src/shared/app-config.ts`. Windows 11 is the
only target for now; development happens on Linux.

**Status:** milestone 3. A character walks in every 45 minutes and asks you to
drink. It plays video clips if you add them, and is a drawn water drop if not. "Later", or no answer for 60 seconds, brings it back after 10 minutes.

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

### See a reminder quickly

Choose "Remind me now" from the tray. To test the timer itself, quit the app,
open PowerShell in the extracted folder and run:

```powershell
.\Sippy.exe --interval-seconds=20 --snooze-seconds=10
```

On Linux: `npm run dev:linux -- -- --interval-seconds=20`

Linux cannot pass clicks through the empty part of the window, so during
development there the whole window blocks clicks.

### Milestone 2 checklist

- [ ] **Focus:** type in Notepad while a reminder appears. No keystroke is lost,
      and Notepad stays the active window, even after you click a button.
- [ ] **Look:** the background is fully transparent, with no box, border or flicker.
- [ ] **Position:** bottom-right corner, just above the taskbar.
- [ ] **Click-through:** clicks next to the character reach the app behind it.
      Both buttons work on the first click.
- [ ] "Drank it" and "Later" make the character walk out and come back on time.
- [ ] With no answer, it leaves after 60 seconds.
- [ ] It has no taskbar button and is not in Alt+Tab.
- [ ] **Sleep:** let the PC sleep past a reminder. One reminder shows after you unlock.
- [ ] **Restart:** quit and reopen the app. The remaining wait carries on.
- [ ] **Scaling:** it looks right at 100%, 125% and 150%.

### Milestone 3 checklist

Copy the four `.webm` files from `tests/fixtures/characters/default` into
`resources\characters\default` inside the extracted folder. The app can stay open.

- [ ] With no clips, the blue drop still appears.
- [ ] After copying the clips, the next reminder shows the purple cat, with no restart.
- [ ] The cat has a clean edge: no black box, dark halo or jagged outline.
- [ ] No blank flash between walking in, talking, idling and walking out.
- [ ] Clicks still pass through beside the cat, and typing is not interrupted.
- [ ] After deleting one clip, the next reminder shows the blue drop again.

## Layout

- `src/main`: main process. OS-specific code belongs in `src/main/platform`.
- `src/preload`: the typed bridge between the main process and pages.
- `src/renderer`: React pages.
- `src/shared`: types and constants used by all of them.
- `assets/characters/<id>`: a character's clips and its `manifest.json`. See
  [docs/characters.md](docs/characters.md).
- `scripts/make-demo-character.py`: renders the demo cat used to test the clip
  player (needs Python, Pillow and ffmpeg).
- `scripts/generate-icons.py`: draws the icons (needs Python and Pillow).
