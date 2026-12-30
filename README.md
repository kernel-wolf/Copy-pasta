# Copy Pasta — a simple guide

Copy Pasta is a small Chrome tool that lets you select, copy, and paste on websites that try to stop you — for example, code on learning sites like `litcoder.in`.

It works only in **Google Chrome** (also works in browsers built on Chrome, like Edge and Brave). Everything stays on your computer: no account, no sign-up, nothing sent to a server.

---

## What Copy Pasta actually does

- **Unblocks copy and paste on the page.** Some websites add code that cancels your selection, right-click, copy, or paste. Copy Pasta stops that blocking code from getting in the way, so normal selecting, **Ctrl + C / Ctrl + V** (or **Command + C / V** on a Mac), and right-click work again. It can also copy all the text on a page, or paste text straight into a code editor when a site shows a "paste not allowed" message.
- **Can hide tab switches (only when you turn it on for a site).** When you switch tabs, Chrome really does switch tabs. If you turn on **Hide tab switches from this site**, Copy Pasta tells that website "this tab is still visible and active," so the website's code never gets the signal that you left. That means the tab switch is **not registered by the page** — it is not recorded and then hidden later. This option is off unless you turn it on for a specific site.

## Important limits

- **It only blocks browser signals on the page.** It cannot hide your camera, microphone, screen sharing, leaving full screen, or a separate locked-down test app.
- **It cannot control a website's own server.** If a website checks in with its server in a different way (for example, a server-side timer or "heartbeat"), this tool may not stop that.
- **Turn tab-switch hiding on before the page loads.** For it to work, switch it on and then reload the page (see Part 5). It is off on every other site by default.
- **Some pages are harder to unblock.** Text inside a picture/canvas, a protected embedded frame, or a very custom editor may still not work perfectly. In those cases, try **Copy all page text** or **Paste into editor** in the popup.
- **Use it responsibly.** Follow the rules of the website, class, or test you are using.

---

## Part 1: Download it from GitHub (do this once)

You don't need to install any extra programs.

1. Open **Google Chrome** and go to the project page:
   **https://github.com/kernel-wolf/Copy-pasta**
2. Click the green **Code** button, then click **Download ZIP**.
3. The download saves a file called something like `Copy-pasta-main.zip` in your **Downloads** folder.
4. Open that file to unzip (extract) it:
   - **Windows:** right-click the ZIP file → **Extract All…** → **Extract**.
   - **Mac:** double-click the ZIP file.
5. You now have a folder named `Copy-pasta-main`. **Keep this folder** — Chrome will use it in the next step. You can move it to your Documents or Desktop if you like, but don't delete it or rename individual files inside it.

---

## Part 2: Install it in Chrome (do this once)

1. In Chrome's address bar (where you type websites), type `chrome://extensions` and press **Enter**.
2. In the top-right corner, switch on **Developer mode**.
   - You'll see a few extra buttons appear. This is normal; Chrome just needs this switch to load the downloaded tool.
3. Click **Load unpacked**.
4. In the file picker, find the **Copy-pasta-main** folder you extracted in Part 1 and click **Select Folder** (or **Open**).
5. You should now see a **Copy Pasta** card in the list, with a puzzle-piece icon. That means it's installed.

**Pin it so it's easy to reach:** click the puzzle-piece icon near the top-right of Chrome, find **Copy Pasta**, and click the pin icon next to it. The Copy Pasta icon will now stay in Chrome's toolbar.

**One last step:** reload any tabs that were already open before you installed it. Just click the reload (circular arrow) button on each tab.

---

## Part 3: Everyday use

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

## Part 4: Turn it off for a specific website

By default, Copy Pasta is **on for every website**. If you want it to leave a certain site alone:

1. Open that website.
2. Click the **Copy Pasta** icon.
3. Switch off **Unblock copy & paste here**. The badge at the top changes from **Active** to **Paused**.
4. Reload the page so the site's own behavior fully returns.

To turn it back on later, open that site, click the icon, and switch it back on — or click **Resume** next to the site name in the **Paused sites** list in the popup.

---

## Part 5: Stop a website from reporting tab switches

Some learning or test websites warn you — or say they will report you — when you switch to another tab. To stop that on a specific site:

1. Open that website (for example `litcoder.in`).
2. Click the **Copy Pasta** icon.
3. Switch on **Hide tab switches from this site**.
4. **Reload the page once.** This is important — turn it on before the page loads, or reload after turning it on.

With this on, that website is told the tab is still visible and focused even when you switch away, so it won't notice the switch. It is **off for every other site**, so things like videos pausing when you leave the tab still work normally. To turn it off again, switch the toggle off and reload the page.

**Important note:** This hides tab switches that the website checks inside your browser. It cannot stop tests that use your camera, your microphone, screen sharing, or a separate locked-down test app. Also, if a test sends a "left the page" message to its own server another way, I need that specific page to add a fix.

---

## Getting updates later

When a newer version is posted on GitHub:

1. Go back to **https://github.com/kernel-wolf/Copy-pasta** and download the ZIP again (Part 1).
2. Extract it to a new folder and note its name (for example `Copy-pasta-main`).
3. Go to `chrome://extensions`, click **Remove** on the old **Copy Pasta** card, then click **Load unpacked** and pick the new folder (Part 2).
4. Reload any open website tabs.

---

## Troubleshooting

| Problem | What to try |
| --- | --- |
| Nothing happens on a site | Click the Copy Pasta icon and check that it says **Active**, not **Paused**. Then reload the page. |
| I installed it but an already-open tab still blocks copying | Reload that tab (circular arrow button). |
| The Copy Pasta card shows an error | Go to `chrome://extensions`, click **Remove**, then repeat Part 2 and pick the folder you extracted in Part 1. |
| A code editor still says "copy paste is not allowed" | Click inside the editor, open the Copy Pasta icon, and use **Paste into editor**. |
| A site still warns about switching tabs | Switch on **Hide tab switches from this site** in the popup, then reload the page. |
| The icon isn't visible | Click the puzzle-piece icon in Chrome's toolbar and pin **Copy Pasta**. |
| Windows asks what to open the ZIP with | Right-click the ZIP file and choose **Extract All…** instead of double-clicking it. |

If a particular website still won't cooperate, tell me the website name and exactly what happens when you try to copy or paste, and I'll adjust it for you.
