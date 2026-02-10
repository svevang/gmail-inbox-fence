// Background service worker for Gmail Inbox Fence

// Set default settings on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['enabled'], (data) => {
    if (data.enabled === undefined) {
      chrome.storage.sync.set({
        enabled: true,
        displayMode: 'dim',
        showBanner: true,
      });
    }
  });
});
