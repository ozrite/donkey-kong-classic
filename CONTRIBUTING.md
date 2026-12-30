# Contributing to Donkey Kong Classic

Thanks for helping improve this arcade tribute. Contributions are welcome, whether you found a physics bug, want to improve accessibility, or have an idea for a new level.

## Quick start

1. Fork the repository and create a descriptive branch.
2. Install **Node.js 22.12 or newer**.
3. Run:

   ```bash
   npm ci
   npm test
   npm start
   ```

4. Make a focused change with clear comments where needed.
5. Run the checks before opening a pull request:

   ```bash
   node --check main.js
   node --check preload.js
   node --check renderer/game.js
   node --check renderer/levels.js
   node --check renderer/menu-ui.js
   npm test
   npm run test:ui
   ```

## Good contributions

- Bug fixes with a reproducible test case.
- Gameplay, performance, accessibility, and controller improvements.
- New chapters that fit the existing data-driven level format.
- Documentation and platform-specific packaging improvements.
- Original procedural art or sound improvements.

Please do not submit copied commercial game assets, Nintendo artwork/audio, or third-party code without a compatible license and clear attribution.

## Pull requests

- Explain what changed and why.
- Include test output and screenshots for visual changes.
- Keep unrelated formatting or refactoring out of the same PR.
- Preserve the developer credit for **Asad Rashid** and all existing copyright notices.

By contributing, you agree that your original contribution is licensed under the repository's [MIT License](LICENSE). Nintendo's intellectual property is not covered by that license.

## Reporting a problem

Open a [bug report](../../issues/new?template=bug_report.yml) with your operating system, game version, steps to reproduce, expected behavior, and actual behavior. Never include passwords, tokens, or personal save data in a public issue.
