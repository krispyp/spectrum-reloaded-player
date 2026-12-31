# Contributing to Spectrum Reloaded Player

A useful first contribution can be a repeatable playback report, a clearer guide or a small rendering fix. Try [Signal Peak](docs/enhancements.md) to learn the player without a game collection.

## Report a problem

Include the browser and operating system, model, tape format, edition, steps to reproduce, expected result and what happened. For an exact release match, include the SHA-256 of the TAP. Say whether the issue occurs in Original, Original+ or Enhanced.

Keep game files, ROMs, saves, screenshots containing private information and raw issue captures out of public reports. The player's issue capture can contain recent screen frames, inputs and memory. Start with written steps and a fingerprint.

## Licensing code contributions

Please contribute only code you have the right to share under the [GNU General Public License version 3 only](LICENSE.txt). Keep existing copyright notices and identify any third-party sources and their terms.

## Change the player

| Task | Start here |
| --- | --- |
| Load a file or inspect ZIP handling | [Tape utilities](src/tapes/) |
| Adjust controls, settings or saved progress | [Controls](src/controls/) |
| Improve instructions or mappings | [Guides](src/guides/) |
| Add a presentation | [Enhancement walkthrough](docs/enhancements.md#connect-a-real-tape) |
| Work on the emulator | [Source, patch locations and build instructions](EMULATOR.md) |

Keep a game-specific technique in its own folder until another presentation needs it. Let the running program own input, timing, collisions and score. Preserve the original picture whenever the scene is uncertain. Release workers, listeners and resources on eject.

Keep patches to JSSpeccy in the documented build steps. The vendored files record an exact upstream revision. Generated runtime files, dependencies, private tapes and build output stay out of Git.

## Check your work

- Run `npm run test:unit` and `npm run build` after [setup](docs/setup.md). Add a focused test for changed behaviour.
- Exercise the affected feature in the browser. For graphics changes, switch views while moving, try both border settings, restart and eject. Check the next tape opens normally.
- For a new game, describe the verified release, model, first playable scene and how you checked the match. Document unsupported cases and fallbacks.
- For tutorial changes, run the [example checks](docs/enhancements.md#make-a-visible-change) and start the example from a fresh browser tab.

## Share the change

Keep the change focused. Explain what players will notice, how to reproduce it and which checks passed. List the creator, source and redistribution terms for any new artwork, sound, code or other material. Include the preferred editable inputs where appropriate. Flag uncertain rights before sharing assets. Never include a game dump or a link to an unauthorised copy.
