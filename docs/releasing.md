# Releasing

Installed copies look for updates in the GitHub Releases of the repository that
built them. That repository must be **public**, because a private one would need an
access token inside the app.

## Once: set up GitHub

1. Create a public repository and push this project to it.
2. Copy the workflow files into place, commit and push:

   ```sh
   mkdir -p .github/workflows
   cp docs/github-workflows/*.yml .github/workflows/
   git add .github && git commit -m "Add GitHub workflows" && git push
   ```

No secrets are needed. The repository address is not written down anywhere: the
build takes it from GitHub Actions.

## Every release

1. Raise the version. This changes `package.json`, commits, and creates the tag:

   ```sh
   npm version patch   # or minor, or major
   git push --follow-tags
   ```

2. Wait for the **Release** workflow. It creates a **draft** release with the
   installer, a `.blockmap` file and `latest.yml`. Updates need all three.
3. Install the draft's `Sippy-Setup-<version>.exe` and try it.
4. Write a few lines about what changed, and press **Publish release**. Installed
   copies only see it from this moment.

Never reuse a version number, and never replace the files of a published release.
If a release is bad, publish a higher version with the fix.

## How updates reach people

- The app looks for a new version a minute after it starts, and then every six hours.
- It downloads the update in the background. The tray menu and the settings then
  offer **Restart to update**. Otherwise it installs the next time the app quits.
- Settings, history and the user's own character clips are kept, because they are in
  `%APPDATA%\Sippy`, not in the app's folder.
- This request to GitHub is the only time the app uses the network.

## The SmartScreen warning

The app is not signed, so Windows shows **"Windows protected your PC"** the first
time someone runs the installer. Tell people this before they download:

> Windows does not know this app yet, so it shows a warning. Choose **More info**,
> then **Run anyway**. Only do this if you downloaded it from our own release page.

- Some browsers also hold the download back. Choose **Keep**.
- Company computers may block unsigned apps completely.
- Without a signature, Windows cannot check who made an update. Updates are still
  downloaded over HTTPS and checked against the hash in `latest.yml`, so protect the
  GitHub account with two-factor authentication.
- The real fix is a code-signing certificate. Prices and rules change, so compare
  the current options when the app has users. Add it in the `win` section of
  `electron-builder.config.ts`.

## Build an installer without GitHub

`npm run build:win` makes the same installer in `dist/`. On Linux it uses Docker. This
build has no update address, so it never looks for updates.

## Names that must not change

Keep `APP_NAME` as it is: settings are stored in a folder with that name, so after a
rename users would start fresh. Never change `APP_ID` after the first release: Windows would treat
it as a different app and install it next to the old one.
