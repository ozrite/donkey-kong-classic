<div align="center">

# Donkey Kong Classic

### Eight chapters. One more run. How high can you climb?

A polished, cross-platform arcade tribute built with HTML5 Canvas, JavaScript, and Electron. Climb impossible girders, leap rolling barrels, swing mighty hammers, and rescue Pauline across eight handcrafted chapters—or chase the leaderboard of your own making in Endless Run.

<img src="docs/assets/social-preview.png" alt="Donkey Kong Classic — eight chapters of barrel-jumping arcade action" width="100%">

[![Download the game](https://img.shields.io/badge/⬇_Download_the_game-v1.0.0-f5b942?style=for-the-badge&labelColor=151a29)](https://github.com/ozrite/donkey-kong-classic/releases/latest)
[![Platform](https://img.shields.io/badge/macOS_·_Windows_·_Linux-Desktop-ef596f?style=for-the-badge&labelColor=151a29)](https://github.com/ozrite/donkey-kong-classic/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-46d9a0?style=for-the-badge&labelColor=151a29)](LICENSE)

**[Download & play](#download--install)** · **[See the chapters](#eight-chapters-one-arcade-adventure)** · **[Controls](#controls)** · **[Build from source](#build-from-source)**

Developed and built by **[Asad Rashid](https://github.com/ozrite)** · Free, offline, and open source

</div>

---

## Why you'll love it

- **A complete arcade adventure** — eight unlockable chapters with distinct locations, stories, layouts, hazards, and rising difficulty.
- **Easy to learn, hard to master** — responsive movement, variable-height jumps, sprinting, ladder leaps, coyote time, and jump buffering.
- **Chase the perfect run** — barrel-hop combos, hammer bonuses, rescue bonuses, extra lives, and a persistent high score.
- **Endless replayability** — Endless Run cycles through all eight stages with escalating speed and hazards.
- **A love letter to the arcade era** — original procedural pixel art, animated night skylines, particles, impact effects, and chiptune-style WebAudio sound.
- **Play your way** — keyboard and gamepad support, fullscreen mode, mute control, and automatic pause when the window loses focus.
- **No launcher. No account. No ads.** Download, open, and play offline.

## A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/assets/title-screen.png" alt="Donkey Kong Classic title screen"></td>
    <td width="50%"><img src="docs/assets/gameplay.png" alt="Jumpman climbing a girder stage while Donkey Kong throws barrels"></td>
  </tr>
  <tr>
    <td align="center"><strong>Press start. Chase the high score.</strong></td>
    <td align="center"><strong>Climb, jump, smash, rescue.</strong></td>
  </tr>
</table>

## Download & install

**Players do not need Node.js, npm, or any development tools.** Choose your platform below. All downloads are available on the **[Releases page](https://github.com/ozrite/donkey-kong-classic/releases/latest)**.

| Your computer | Download | What to do |
| --- | --- | --- |
| **macOS — Apple Silicon**<br>M1, M2, M3, M4, or newer | **[Download .dmg](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/Donkey%20Kong%20Classic-1.0.0-arm64.dmg)** | Open the DMG, then drag **Donkey Kong Classic** into **Applications**. |
| **macOS — Intel** | **[Download .dmg](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/Donkey%20Kong%20Classic-1.0.0-x64.dmg)** | Open the DMG, then drag the game into **Applications**. |
| **Windows 10/11 — installer** | **[Download Setup .exe](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/Donkey%20Kong%20Classic%20Setup%201.0.0.exe)** | Run the installer, choose an install location, and launch from the desktop shortcut. |
| **Windows 10/11 — portable** | **[Download portable .exe](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/Donkey%20Kong%20Classic%201.0.0.exe)** | Save the file anywhere and double-click to play. No installation required. |
| **Linux — most distributions** | **[Download AppImage](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/Donkey%20Kong%20Classic-1.0.0.AppImage)** | Make the file executable, then open it. [Commands below](#linux-appimage). |
| **Debian / Ubuntu / Linux Mint** | **[Download .deb](https://github.com/ozrite/donkey-kong-classic/releases/latest/download/donkey-kong-classic_1.0.0_amd64.deb)** | Open with your software installer, or use the command below. |

> **Not sure which Mac you have?** Choose **Apple menu → About This Mac**. If the chip says Apple M1/M2/M3/M4, use **Apple Silicon**. If it says Intel, use **Intel**.

### macOS security prompt

These free community builds are **not signed or notarized with an Apple Developer certificate**. macOS may therefore warn that the developer cannot be verified.

1. Only use downloads from this repository's official Releases page.
2. Open **Finder → Applications**.
3. Hold **Control**, click **Donkey Kong Classic**, then choose **Open**.
4. Click **Open** again in the confirmation dialog.

If macOS reports that the app is damaged after an interrupted or modified download, download it again. For a quarantined copy downloaded directly from the official release, you can remove that quarantine attribute with:

```bash
xattr -dr com.apple.quarantine "/Applications/Donkey Kong Classic.app"
```

### Windows SmartScreen

Windows may display **“Windows protected your PC”** because the executable is not code-signed. After confirming that the file came from this repository, select **More info → Run anyway**. You do not need to disable antivirus or SmartScreen permanently.

### Linux AppImage

```bash
chmod +x "Donkey Kong Classic-1.0.0.AppImage"
./"Donkey Kong Classic-1.0.0.AppImage"
```

If your distribution does not include FUSE, install its FUSE compatibility package (often `libfuse2`) or extract the AppImage with `./"Donkey Kong Classic-1.0.0.AppImage" --appimage-extract` and run the unpacked application.

### Debian / Ubuntu / Linux Mint

```bash
sudo apt install ./donkey-kong-classic_1.0.0_amd64.deb
```

Then launch **Donkey Kong Classic** from your applications menu.

## Controls

| Input | Action |
| --- | --- |
| **← / →** or **A / D** | Move |
| **Shift** | Sprint |
| **Space** | Jump; hold for a higher jump |
| **↑ / ↓** or **W / S** | Climb ladders |
| **Space while climbing** | Leap off the ladder |
| **Esc** or **P** | Pause / resume |
| **M** | Mute / unmute |
| **Enter** | Confirm menu selections |
| **F1** | How to Play |
| **Gamepad D-pad / left stick** | Move and climb |
| **Gamepad A / Cross** | Jump |
| **Gamepad Start** | Pause |

**Tip:** Jump over consecutive barrels without landing to build a **100 → 200 → 300 → 400 point combo**. Pick up a hammer to smash barrels and fireballs, but watch your footing—you cannot climb while swinging it.

## Eight chapters, one arcade adventure

| Chapter | Stage | Location | What awaits |
| --- | --- | --- | --- |
| **1** | 25m | Construction Site | Learn the ropes on **The First Girder**. |
| **2** | 50m | Oil Depot | Enter **The Fat Factory**: fireballs, oil drums, and moving floors. |
| **3** | 75m | Rooftop Rigging | Take on **Jumpman's Challenge** and faster barrel throws. |
| **4** | 100m | The Top | Survive maximum hazards in **The Cement Factory**. |
| **5** | 125m | Crane Deck | Master double-sided throws in **The Skyline Swing**. |
| **6** | 150m | Dockyard | Find your route through **The Warehouse Labyrinth**. |
| **7** | 175m | Clockworks | Time reversing conveyors in **The Clockwork Tower**. |
| **8** | 200m | The Summit | Reach **The Golden Rooftop** and complete the finale. |

Clearing a chapter unlocks the next. Finish the story, then test your endurance in **Endless Run**.

### Scoring

- **Barrel jumps:** 100 points, increasing with combos
- **Hammer hits:** 300 points for barrels, 500 for fireballs
- **Rescue:** 5,000 points plus the remaining stage bonus
- **Extra life:** every 20,000 points

The **BONUS** timer affects your score only—it never costs a life.

## Build from source

### Requirements

- [Node.js 22.12 or newer](https://nodejs.org/) (includes npm)
- Git

```bash
git clone https://github.com/ozrite/donkey-kong-classic.git
cd donkey-kong-classic
npm ci
npm start
```

Run the automated checks:

```bash
npm test          # Game state, physics, AI, scoring, and regression tests
npm run test:ui   # Live Electron toolbar, menu, and pause/resume tests
```

### Create a desktop package

Build each platform on that platform, or use the included GitHub Actions workflow.

```bash
npm run dist:mac      # macOS: DMG + ZIP
npm run dist:win      # Windows: NSIS installer + portable EXE
npm run dist:linux    # Linux: AppImage + DEB + tar.gz
```

Packages are written to `dist/`. Windows builds require Windows (recommended) or a correctly configured Wine environment. macOS packages must be built on macOS.

## Project structure

```text
donkey-kong-classic/
├── main.js                  Electron main process and native menus
├── preload.js               Secure, context-isolated IPC bridge
├── renderer/
│   ├── game.js              Game engine, physics, AI, input, audio, and screens
│   ├── levels.js            Eight data-driven chapter definitions
│   ├── menu-ui.js           In-window Game / View / Help toolbar
│   ├── index.html           Application shell
│   └── style.css            Responsive, letterboxed presentation
├── build/icon.png           Original application icon
├── tools/                   Tests, artwork capture, and icon generator
├── docs/assets/             README screenshots and social artwork
└── .github/workflows/       Cross-platform release automation
```

The game has **zero runtime npm dependencies**. Electron and electron-builder are development/build dependencies only.

## Save data

High scores and unlocked chapters are saved locally:

- **macOS:** `~/Library/Application Support/Donkey Kong Classic/`
- **Windows:** `%APPDATA%\Donkey Kong Classic\`
- **Linux:** `~/.config/Donkey Kong Classic/`

No account, telemetry, analytics, or network connection is required to play.

## Troubleshooting

| Problem | Solution |
| --- | --- |
| macOS says the developer cannot be verified | Control-click the app and choose **Open**. See the [macOS notes](#macos-security-prompt). |
| Windows SmartScreen appears | Verify the official download, then choose **More info → Run anyway**. |
| AppImage will not open | Run `chmod +x` on the file and install your distribution's FUSE compatibility package if needed. |
| No sound on the first screen | Press a key once to unlock WebAudio, then check **M** and **Game → Mute Sound**. |
| Gamepad is not detected | Connect it before launching, then press any gamepad button once. |
| The game pauses unexpectedly | Losing window focus automatically pauses gameplay; press **Esc**, **P**, or **Resume**. |
| `npm ci` cannot install Electron | Check Node.js 22.12+, your network/proxy settings, and npm's install-script permissions. |

Still stuck? **[Open a bug report](https://github.com/ozrite/donkey-kong-classic/issues/new?template=bug_report.yml)** with your OS, game version, and steps to reproduce.

## Contributing

Bug reports, fixes, original levels, accessibility improvements, and documentation updates are welcome. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** and check the **[open issues](https://github.com/ozrite/donkey-kong-classic/issues)** before starting.

If you enjoy the game, **star the repository** and share it with someone who loves the arcade.

## License & fan-project notice

The original source code and original procedural artwork are available under the **[MIT License](LICENSE)**. Copyright © 2026 **Asad Rashid**.

This is an independent, non-commercial fan project. **Donkey Kong**, its characters, and related trademarks belong to **Nintendo**. Nintendo did not create, endorse, sponsor, or affiliate with this project. The MIT license applies only to this project's original work and does not grant any rights to Nintendo's intellectual property. No original Nintendo art, audio, ROMs, or game assets are included.

---

<div align="center">
  <strong>Built with JavaScript, Canvas, Electron—and a fondness for the golden age of arcade games.</strong><br>
  <a href="https://github.com/ozrite/donkey-kong-classic/releases/latest"><strong>Download Donkey Kong Classic and start climbing.</strong></a>
</div>
