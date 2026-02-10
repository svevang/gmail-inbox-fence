# Gmail Inbox Fence 🏗️

The stream of activity does not relent. But, you don't need to archive
everything to start over. Set a "fence" date in your Gmail inbox and achieve
Inbox Zero relative to that point in time. Everything before your fence gets
visually separated. 

## Features

- **Set a fence date** — pick any date/time as your fresh start
- **Two display modes:**
  - **Dim** — old emails fade to 20% opacity (hover to peek)
  - **Hide** — old emails are completely hidden from view
- **Status banner** in Gmail showing your fence info and inbox zero progress
- **Non-destructive** — emails are NOT deleted or archived, only visually treated
- Settings sync across Chrome devices

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right)
3. Click **"Load unpacked"**
4. Select the `gmail-inbox-fence` folder
5. The extension icon will appear in your toolbar
6. Open Gmail, click the extension icon, set your fence date, scroll down and
   click **"Set Fence"**

## How It Works

The extension runs a content script on Gmail that:
1. Scans email rows in your inbox
2. Reads each email's date from Gmail's DOM
3. Compares it to your fence date
4. Applies the appropriate visual treatment (dim/hide)
5. Shows a status banner with your progress

A MutationObserver watches for Gmail's dynamic content loading, so new rows are processed automatically as you scroll or navigate.

## Tips

- **Adjust the mode**: "Dim" is great for a gradual transition, "Hide" for a clean break.
- **Disable temporarily**: Use the toggle in the popup to turn the fence on/off without losing your settings.

## Limitations

- Only works on Gmail's web interface (mail.google.com)
- Date parsing depends on Gmail's DOM structure, which Google may change
- Does not modify emails in any way — purely visual
- Works in the inbox view; may not apply in other views (Sent, Drafts, etc.)
