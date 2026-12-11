# BetterGitHub

A Firefox and Zen WebExtension that replaces the Top repositories section in GitHub's dashboard and navigation menu. It provides editable repository and profile shortcuts plus a sortable list of starred repositories. Stars and their avatars load in the background. Lists, ordering, and section visibility are stored in the extension's local browser storage.

## Local installation

1. Open `about:debugging#/runtime/this-firefox` in Firefox or Zen.
2. Select **Load Temporary Add-on**, then select `manifest.json` in this directory.
3. Refresh GitHub. If the previous Violentmonkey userscript is enabled, disable it while trying this extension to avoid duplicate panels.

The temporary installation lasts until the browser restarts. The extension starts with its own local storage.

## Development

- `github.js` starts the extension and mounts the shortcuts in GitHub's dashboard and navigation menu.
- `github-panel.js` renders the lists, editing controls, and icons.
- `github-stars.js` loads starred repositories and preloads their avatars.
- `github-storage.js` reads and writes lists, section visibility, and star order.
- `styles.css` styles the shortcuts.

Firefox and Zen load the scripts in the order listed in `manifest.json`. After editing, click **Reload** in `about:debugging` and refresh GitHub.

## License

The BetterGitHub extension source code is licensed under the [Mozilla Public License, version 2.0](LICENSE).
