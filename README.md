# Filen Customizable — unofficial desktop client

This independent fork of [Filen Desktop](https://github.com/FilenCloudDienste/filen-desktop) adds **Settings → General → Navigation**. Chats, Contacts and Notes are visible by default. Switch any of them off to remove its sidebar button immediately. Reset restores all three in their original order. Features, notifications, direct links, Cloud Drive and Settings remain available.

Preferences are local to the current account and profile. A fresh installation uses a separate Electron profile, so sign in again. Avoid running two clients against the same sync folders, drive mount or service ports. Windows uses a machine-wide installer and shared WinFSP driver; close active mounts before installation. macOS FUSE-T is also shared.

## Updates

Updates are manual. Opening General checks the [latest stable upstream release](https://github.com/FilenCloudDienste/filen-desktop/releases/latest) through GitHub's public API. GitHub receives a network request without credentials. A warning appears for a newer version or a failed check. No release is downloaded or installed. A newer upstream version does not imply a corresponding fork release exists.

To update the fork, review and merge upstream security fixes, update the pinned web revision and SHA-256 in `build/web.mjs` as needed, rebase `build/web.patch`, then retest and rebuild. Keep the desktop version aligned with the upstream base for the warning. Install the new **Filen Customizable** build over the old fork.

## Downloads and automatic releases

Every branch push builds four separate GitHub Actions artifacts. Each ZIP extracts into one folder:

| OS | Intel/AMD 64-bit | ARM64 |
| --- | --- | --- |
| Windows | `FilenCustomizable-windows-unsigned-x64.zip` | `FilenCustomizable-windows-unsigned-arm64.zip` |
| Linux | `FilenCustomizable-linux-x64.zip` | `FilenCustomizable-linux-arm64.zip` |

Extract the entire folder. Run `Filen Customizable.exe` on Windows or `./filen-customizable` on Linux. Windows ZIPs are unsigned, so Windows may warn about an unknown publisher. They do not install WinFSP.

After both platforms succeed on `main`, GitHub Actions publishes the four ZIPs and `SHA256SUMS` to **Releases**. Tags combine the desktop version and workflow run number (for example, `v3.0.55-build.42`). Each release points to the exact push commit. Earlier releases remain available. Other branches upload Actions artifacts only. The repository must allow the release job to write contents and create tags.

## Build and install

Use this fork's checkout, Node.js 24, npm, Git and tar. The first build needs network access to npm, GitHub and the upstream native dependency hosts. Run from the repository root:

```sh
npm ci
npm test
npm --prefix .web run lint
node build/rclone/fetch.mjs
npm run build
```

`npm run build` verifies native dependency versions, lints and compiles Electron, and builds the patched production renderer. `npm run lint` and `npm run tsc` run the desktop checks separately. For development run `npm run web:dev` and `npm run dev` in separate terminals. The development server must be on localhost:5173.

Run one packaging command **on the target OS** after fetching native dependencies there. Each command rebuilds and clears `prod/`. Outputs are named `FilenCustomizable_*` for x64 and arm64.

| Platform | Command | Installation |
| --- | --- | --- |
| Linux | `npm run build:linux` | Install the matching `.deb` or `.rpm` through your package manager, or make the AppImage executable and run it. Building all formats requires unzip, rpm/rpmbuild and standard Electron build tools. |
| Windows testing | `npm run build:win:test` | No certificate needed. Extract the matching unsigned test ZIP and run `Filen Customizable.exe` inside the extracted folder. Windows may warn about an unknown publisher. The ZIP does not install WinFSP. |
| Windows release | `npm run build:win` | Run the matching signed NSIS `.exe`. Provide your own certificate via `CSC_LINK` and `CSC_KEY_PASSWORD`. |
| macOS | `npm run build:mac` | Open the notarized DMG and drag Filen Customizable into Applications. Use Xcode 26+, a Developer ID Application identity, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID`. |

For a separate manual build, open **Build Filen Customizable installers** in GitHub Actions. Select `win` and leave **Build signed Windows installers** unchecked for the `FilenCustomizable-win-unsigned-test` artifact. Extract the artifact first, then extract the inner x64 or ARM64 ZIP. Only use unsigned builds you trust for personal testing.

Signed Windows installers require `WIN_CSC_LINK` and `WIN_CSC_KEY_PASSWORD` secrets. Selecting `all` also runs macOS, which requires `CSC_LINK`, `CSC_KEY_PASSWORD` and the Apple secrets above. The manual workflow does not publish releases. Upstream `build/ci` installer and updater scripts target official identifiers and feeds; do not run them against a personal installation.

## Source and verification

- Desktop base: [3.0.55, 938440d](https://github.com/FilenCloudDienste/filen-desktop/commit/938440d90297a7a40912771f5c9b3a3f24773f2e). Identity: `io.github.higihigi.filen.customizable`; Linux package and executable: `filen-customizable`. Logs use `filen-customizable/logs` under the platform configuration directory.
- Renderer: [@filen/web 0.2.3, 930b12a](https://github.com/FilenCloudDienste/filen-web/commit/930b12a81fdf384a17c8505ac21a91c577e96bbf). `npm run web:prepare` verifies the source archive, extracts it to generated `.web/`, applies the tracked patch, and runs `npm ci` with the upstream lockfile. Edit the tracked patch for permanent changes. Delete `.web/` for a clean rebuild. The desktop lockfile no longer installs the precompiled web package.
- Vite output goes to `dist/web`. `src/lib/serve.ts` serves it at `filendesktop://bundle`; `build/afterPack.js` checks the packaged ASAR for the navigation code.
- In the renderer, `src/components/mainContainer/sideBar/index.tsx` (`SideBar`) conditionally renders the existing `Button` components. `src/components/settings/general/index.tsx` (`General`) hosts `Navigation` and `UpstreamNotice`. `src/hooks/useNavigationVisibility.ts` uses General's localStorage store with `navigationVisibility:<userId>` and subscribes to storage events. Only a visible-to-hidden transition on the active route redirects to Cloud Drive. New strings use i18next's English fallback.
- Neither upstream package defines a test runner. `npm test` uses Node's test runner, React and jsdom. Before distributing, smoke-test login, keyboard navigation, each toggle, restart, reset, notification links, sync and encrypted file access on each intended OS and architecture.

## License

Original Filen software copyright Filen Cloud Dienste UG (haftungsbeschränkt) and contributors. Distributed under the [GNU AGPL v3](LICENSE). Preserve notices and provide corresponding source, including the pinned web source, modifications and build instructions, with distributed builds. Review trademark permissions and signing requirements before distributing. This fork retains upstream artwork and is unaffiliated with Filen.
