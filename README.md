# Auto Group New Tabs for Microsoft Edge

This extension for Microsoft Edge automates tab management by creating a new group for every tab and providing tools to manage them efficiently.

## 🚀 Features

*   **Automatic Group Creation**: Every new tab (opened via "+" or Ctrl+T) is automatically placed in a new group.
*   **Smart Naming**: The extension analyzes URLs and search queries (Google, Bing, DuckDuckGo, etc.) to automatically name groups based on content.
*   **Hotkeys**: Fast group management without using the mouse.
*   **Group History**: A dedicated popup menu stores recently closed groups, allowing you to restore them anytime.
*   **Persistent State**: Closed group history is saved even after restarting the browser.

## ⌨️ Hotkeys

| Shortcut | Action |
|------------|-----|
| `Alt + 1` | Create a new tab (default behavior) |
| `Alt + 2` | Create a new tab **in the current group** |
| `Alt + 3` | Close current group (saves to history) |
| `Alt + 4` | Restore the last closed group |

## 🛠 Installation

1.  Clone this repository or download the ZIP archive.
2.  Open Microsoft Edge and navigate to `edge://extensions/`.
3.  Enable **Developer mode** using the toggle in the menu.
4.  Click **Load unpacked**.
5.  Select the extension folder.

## 📂 Project Structure

*   `manifest.json`: Extension configuration (Manifest V3).
*   `background.js`: Core service worker logic for handling tab creation events, commands, and context menus.
*   `popup.html` / `popup.js`: UI and logic for the history popup.
*   `icons/`: Directory containing extension icons.

## 🧩 How it works

The extension leverages the `chrome.tabs` and `chrome.tabGroups` APIs. On tab creation, `background.js` checks the source and determines whether to create a new group or add the tab to an existing one (via `Alt + 2`). When a group is closed using `Alt + 3`, its metadata and tabs are saved to `chrome.storage.local`.

## 📝 License

MIT
