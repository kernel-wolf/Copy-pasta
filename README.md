# Copy Pasta — a simple guide

Copy Pasta is a small Chrome tool that lets you select, copy, and paste on websites that try to stop you — for example, code on learning sites like `litcoder.in`.

It works only in **Google Chrome** (also works in browsers built on Chrome, like Edge and Brave). Everything stays on your computer: no account, no sign-up, nothing sent to a server.

---

## Part 1: Install it (do this once)

You already have the **Copy Pasta** folder on your computer. Keep all the files together in that folder — don't delete or move individual files.

1. Open **Google Chrome**.
2. In the address bar (where you type websites), type `chrome://extensions` and press **Enter**.
3. In the top-right corner, switch on **Developer mode**.
   - You'll see a few extra buttons appear. This is normal; Chrome just needs this switch to load a local tool.
4. Click **Load unpacked**.
5. A file picker opens. Find and select the **Copy Pasta** folder, then click **Select Folder** (or **Open**).
6. You should now see a **Copy Pasta** card in the list, with a puzzle-piece icon. That means it's installed.

**Pin it so it's easy to reach:** click the puzzle-piece icon near the top-right of Chrome, find **Copy Pasta**, and click the pin icon next to it. The Copy Pasta icon will now stay in Chrome's toolbar.

**One last step:** reload any tabs that were already open before you installed it. Just click the reload (circular arrow) button on each tab.

---

## Part 2: Everyday use

### Copy and paste normally

- Highlight text or code with your mouse — even on sites that normally won't let you.
- Press **Ctrl + C** to copy (**Command + C** on a Mac).
- Click into a text box or code editor and press **Ctrl + V** (**Command + V** on a Mac) to paste.
- Right-click still works, so you can use **Copy**, **Paste**, and the rest of the menu.

### If a code editor refuses to paste

Some sites show a "copy paste is not allowed" message even after the normal fix. For those:

1. Select and copy your code as usual (or copy it from anywhere else).
2. **Click inside the code editor** so your cursor is there.
3. Click the **Copy Pasta** icon in Chrome's toolbar.
4. Click **Paste into editor**.

Your code goes straight into the editor. If the clipboard is empty, Copy Pasta uses the last thing you copied on that page instead.

### Extra button: Copy all page text

If you just want everything on the page as plain text: click the **Copy Pasta** icon, then **Copy all page text**. You can paste it into any document.

---

## Part 3: Turn it off for a specific website

By default, Copy Pasta is **on for every website**. If you want it to leave a certain site alone:

1. Open that website.
2. Click the **Copy Pasta** icon.
3. Switch off **Unblock copy & paste here**. The badge at the top changes from **Active** to **Paused**.
4. Reload the page so the site's own behavior fully returns.

To turn it back on later, open that site, click the icon, and switch it back on — or click **Resume** next to the site name in the **Paused sites** list in the popup.

---

## Troubleshooting

| Problem | What to try |
| --- | --- |
| Nothing happens on a site | Click the Copy Pasta icon and check that it says **Active**, not **Paused**. Then reload the page. |
| I installed it but an already-open tab still blocks copying | Reload that tab (circular arrow button). |
| I updated the files and want Chrome to pick up the changes | Go to `chrome://extensions`, find the **Copy Pasta** card, and click the reload icon on that card. Then reload the website tab. |
| A code editor still says "copy paste is not allowed" | Click inside the editor, open the Copy Pasta icon, and use **Paste into editor**. |
| The icon isn't visible | Click the puzzle-piece icon in Chrome's toolbar and pin **Copy Pasta**. |
| Copy Pasta card shows an error | Go to `chrome://extensions`, click **Remove** on the Copy Pasta card, then repeat Part 1 to load the folder again. |

If a particular website still won't cooperate, tell me the website name and exactly what happens when you try to copy or paste, and I'll adjust it for you.
