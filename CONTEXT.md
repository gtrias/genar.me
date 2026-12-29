# genar.me

A personal site presented as a 1979 green-phosphor console: a shell on the CRT glass, with a side panel of links and keys.

## Language

**Screensaver**:
A full-screen animation shown on the glass in place of the terminal. Thirteen exist, from starfield to marquee.
_Avoid_: Idle animation, screen blanker

**Idle**:
The state of a visitor who has given no input for 60 seconds. Idle starts a Screensaver.
_Avoid_: Inactive, AFK

**Wake input**:
Any key, click, touch or keypad press that ends a Screensaver. It is swallowed and never reaches the shell.
_Avoid_: Dismiss key

**Archive**:
The section that presents fiction-os, the collection of fictional operating systems, apart from the projects.
_Avoid_: fake-os (its first name, still the name of its repository)

**System**:
One computer of the collection, rebuilt as a tribute.
_Avoid_: Clone, replica

**Easter egg trigger**:
The undocumented `screensaver` command that starts a Screensaver on demand, bypassing Idle.
_Avoid_: Debug command

**Now log**:
Dated lines saying what Genar is doing now: the lines of genar-brand's `now.yaml` plus the newest blog post. The terminal prints it (`now`, `tail -f /var/log/now`) and /classic shows it as its Now section.
_Avoid_: Status, activity feed

**Last write**:
The newest line of the Now log, shown in the BIOS and on the strip of the console's front panel.
_Avoid_: Last build, last update
