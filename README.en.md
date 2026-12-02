# ghwho

Private notes beside GitHub usernames. Maintained by [w940853815](https://github.com/w940853815), based on [suolk/ghwho](https://github.com/suolk/ghwho).

[Latest release](https://github.com/w940853815/ghwho-chrome/releases/latest) · [Report an issue](https://github.com/w940853815/ghwho-chrome/issues) · [简体中文](README.md)

## Features

- Notes beside usernames on profiles, issues, pull requests, comments and member lists, once per user within each record.
- Compact blue labels with truncated long notes. Click to edit or hover to preview the full text and HTTP/HTTPS links.
- No annotations in status summaries, timeline actions (approvals, merges or branch deletion), body mentions, avatar-only links or hovercards. Comment authors and sidebar users keep their notes. Add notes from a user profile or the extension manager.
- The **Show notes** switch in the extension panel updates all open GitHub pages immediately. It also hides add-note controls and persists across reloads without deleting notes. The manager remains available.
- Notes take priority in the manager. Select **Edit** to change or delete a note, and expand **Import & export** for data tools.
- **Exact time** replaces relative GitHub times with `YYYY-MM-DD HH:mm:ss` in your computer's local time zone. Off by default, the preference persists and updates open GitHub tabs. Turning it off restores the original format; it works independently of note visibility.
- On GitHub notifications, select **Unread**, then **Open all unread (N)** in the list’s bulk-action toolbar. Checking rows changes the button to **Open selected (N)** with a live count and opens only those notifications. With no selection, it restores all-unread mode and uses GitHub’s filtered pagination total. Collect all pages matching the current filters before opening background tabs, preserving comment anchors. Repeated clicks skip links already opened on this page; failures can retry the remaining items. Changing filters stops the operation. Keep the notifications page open until it finishes.
- Search, add, edit, delete and import/export JSON backups.
- Chinese and English, with light and dark themes.

## Screenshots

These screenshots render the current extension code on mock pages. All accounts, notes, repositories and notifications are fictional; no personal browser data is included. The examples use the Chinese interface.

### Manage notes and display preferences

Search, add and edit notes, toggle notes and exact timestamps, or expand the footer to import and export JSON.

<img src="images/manager.jpg" alt="Note manager with fictional accounts, search, display switches and JSON import/export" width="400">

### Inline notes and exact timestamps

Notes appear beside comment authors and sidebar users. Timestamps include seconds; click a note to edit it.

![Mock pull request showing inline notes and timestamps with seconds](images/notes-and-time.jpg)

### Open notifications in bulk

The button sits beside the selection count. Selecting rows shows **Open selected (N)** and opens each in a background tab. With no selection, it opens all unread notifications matching the current filters.

![Mock notification list with two rows selected and the Open selected (2) button](images/notifications.jpg)

## Install

Download and extract the matching ZIP from [Releases](https://github.com/w940853815/ghwho-chrome/releases/latest).

| Browser | Package | Installation |
| --- | --- | --- |
| Chrome 109+ | `ghwho-chrome-*.zip` | `chrome://extensions` → Developer mode → Load unpacked |
| Edge 109+ | `ghwho-edge-*.zip` | `edge://extensions` → Developer mode → Load unpacked |
| Brave, Vivaldi, Arc and other Chromium browsers | Chrome package | Load unpacked from the extensions page; requires compatible APIs, not individually tested |
| Firefox 140+ | `ghwho-firefox-*.zip` | `about:debugging#/runtime/this-firefox` → Load Temporary Add-on → select the extracted `manifest.json` |

Firefox removes temporary extensions on restart. Permanent installation in standard Firefox requires Mozilla signing; no signed XPI is provided here. Safari requires separate conversion, packaging and signing and is not included.

Refresh GitHub after loading. Only `https://github.com/*` is supported, not self-hosted GitHub Enterprise.

## Update and migrate

Export a JSON backup, extract the new package over the original installation directory without changing its path, reload the extension, then refresh GitHub. When changing browser, installation path or extension ID, use **Merge** to import your backup into the new extension.

**Replace** removes existing notes absent from the backup. Note imports preserve language, visibility and timestamp preferences.

Releases provide download packages, not automatic browser installation. This fork is not listed in extension stores. Store-external CRX installation is restricted by browser and OS policies, so unpacked packages are provided instead.

## Data and privacy

Notes, visibility, timestamp and language preferences use `storage.sync`: they are stored locally and may sync through your browser account when browser sync is enabled. This is not strictly local-only storage or automatic sync across browser brands.

There is no application server. Clicking **Open all unread** fetches notification pages using your existing GitHub session. It does not explicitly mark notifications read or done; GitHub handles read status when a notification is opened. Notification URLs stay in page memory and are never synced. Permissions are limited to `storage` and `https://github.com/*`. Notes are inserted as text; the visibility switch hides them visually without encrypting or deleting them.

Notes are limited to 2,000 characters; sync storage is approximately 100 KB and 512 items including settings. Export a backup before uninstalling.

The repository and packages contain no personal notes. GitHub Issues are public: do not post private notes or unredacted screenshots.

## Development and releases

Node.js 24; no third-party dependencies:

```sh
node --test
node scripts/pack.mjs
python3 tests/check-packages.py
```

Serve `tests/notifications.html` over local HTTP for mocked regression checks covering pagination, selection counts and scope, deduplication, failures, retries and navigation cancellation. This does not replace live GitHub acceptance.

Open `tests/content.html` in a browser. `PASS` confirms the regression checks for deduplication, annotation placement, editing, exact timestamps and dynamic updates.

The optional toolbar-popup regression check requires desktop Chrome and Playwright (`npm install --no-save --package-lock=false playwright`). Run `node tests/popup-size.cjs` to check automatic popup sizing in Chinese and English with zero and 172 notes, plus responsive manager layouts. It uses a temporary profile without personal browser data. A tab with a fixed viewport cannot replace this check.

The packer writes Chrome, Edge and Firefox ZIPs to `dist/`, including the license and documentation.

Every push to `main` runs [the release workflow](.github/workflows/release.yml), checks the source, builds the packages and publishes a GitHub Release using the built-in `GITHUB_TOKEN`. Incomplete releases remain drafts. Rerunning the same workflow run reuses its version.

The manifest version (`1.0.4`) is the release baseline. CI adds the workflow run number minus one to the patch number, yielding `1.0.4`, `1.0.5`, etc., and stamps the packaged manifest without committing version-only changes. Local builds use the baseline. Do not lower the baseline or reset the workflow's run sequence.

GitHub matching rules live in `src/selectors.js` and may need updates when GitHub changes its markup.

## Acknowledgments and license

Thanks to **[suolk/ghwho](https://github.com/suolk/ghwho)** for the original notes, previews, localization and backup implementation. This project preserves its Git history and MIT copyright notice, adds a visibility switch, browser packages and automatic releases, and updates project links.

Original code © 2026 suolk; modifications © 2026 w940853815. [MIT license](LICENSE).
