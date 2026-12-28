# Windows checklist

Run this on a real Windows 11 PC before a release. Development happens on Linux,
so nothing here is covered by the automated tests.

For quick reminders, quit the app and run this in PowerShell:

```powershell
& "$env:LOCALAPPDATA\Programs\desktop-companion\Sippy.exe" --interval-seconds=20 --snooze-seconds=10
```

These switches win over the interval chosen in the settings.

## Install

- [ ] The installer needs no administrator rights, and starts the app when it is done.
- [ ] There are shortcuts on the desktop and in the Start menu, with the drop icon.
- [ ] Installing again over a running copy works, and keeps settings and history.
- [ ] Uninstalling from Windows Settings > Apps removes the app, its shortcuts and its
      entry in Startup apps.
- [ ] After a release: an older installed copy offers "Restart to update" and comes back
      as the new version. See [releasing.md](releasing.md).

## Start and tray

- [ ] The app starts with no window and no taskbar button.
- [ ] The tray icon is sharp, and right-click shows the menu.
- [ ] Starting the app again opens the settings and adds no second icon.
- [ ] "Quit" removes the icon, and Task Manager lists no `Sippy.exe`.

## Focus and clicks

- [ ] Typing in Notepad continues while a reminder appears and after a button is clicked.
- [ ] Clicks beside the character reach the app behind it. Both buttons work on the first click.
- [ ] No taskbar button, and not in Alt+Tab.
- [ ] With no answer, the character leaves after 60 seconds and returns after the snooze.

## Look

- [ ] Fully transparent background, with no box, border, halo or flicker.
- [ ] Sharp and correctly placed at 100%, 125% and 150% scaling.
- [ ] The drawn drop waves when it arrives, and jumps after "Drank it".
- [ ] Settings > Character > **Open folder** opens a folder. With clips in it, the video
      character plays from the next reminder. With one missing, the drawn drop appears and
      the settings say which file was not found.

## Dragging and monitors

- [ ] The character can be dragged by its body and stays put when released.
- [ ] Dragging does not take focus from the app being used.
- [ ] It can be dragged to a second monitor, also one with different scaling, and the next
      reminder appears there.
- [ ] After unplugging that monitor, the next reminder appears on the main one.
- [ ] "Reset" in the settings returns it to the bottom-right corner.

## Quiet times

- [ ] No reminder during a fullscreen video (F11 or YouTube), a fullscreen game, or a
      PowerPoint slide show. One appears within 30 seconds of leaving it.
- [ ] A maximised window is not fullscreen, so reminders still appear.
- [ ] Outside working hours nothing appears, also with hours past midnight.
- [ ] "Pause for 1 hour" works from the tray and from the settings.

## Settings and history

- [ ] Every setting is still there after quitting and starting again.
- [ ] Text typed in "Message" is what the character says at the next reminder. With the
      field empty, it says the usual text.
- [ ] "Start with Windows" adds the app to Task Manager > Startup apps, and it starts after
      signing in. Turning it off removes it.
- [ ] "Sound" plays a soft chime when the character speaks.
- [ ] "Reduced animation" shows a still character that fades in and out.
- [ ] "Drank it" raises today's count and the chart straight away.

## Sleep, clock and memory

- [ ] After sleeping past a reminder, exactly one appears after unlocking.
- [ ] After changing the Windows clock back and forward, reminders keep coming.
- [ ] After a full day, memory in Task Manager is about the same as after the first
      reminder. Write both numbers down.
