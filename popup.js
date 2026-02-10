document.addEventListener('DOMContentLoaded', () => {
  const fenceDateInput = document.getElementById('fence-date');
  const showBannerCheck = document.getElementById('show-banner');
  const enabledCheck = document.getElementById('enabled');
  const saveBtn = document.getElementById('save-btn');
  const clearBtn = document.getElementById('clear-btn');
  const statusEl = document.getElementById('status');
  const searchQueryEl = document.getElementById('search-query');

  // Load saved settings
  chrome.storage.sync.get(
    ['fenceDate', 'displayMode', 'showBanner', 'enabled'],
    (data) => {
      if (data.fenceDate) {
        fenceDateInput.value = data.fenceDate;
        updateSearchQuery(data.fenceDate);
      } else {
        // Default to now
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        fenceDateInput.value = now.toISOString().slice(0, 16);
        updateSearchQuery(fenceDateInput.value);
      }

      if (data.displayMode) {
        const radio = document.querySelector(`input[name="mode"][value="${data.displayMode}"]`);
        if (radio) radio.checked = true;
      }

      if (data.showBanner !== undefined) {
        showBannerCheck.checked = data.showBanner;
      }

      if (data.enabled !== undefined) {
        enabledCheck.checked = data.enabled;
      }
    }
  );

  // Update search query hint when date changes
  fenceDateInput.addEventListener('change', () => {
    updateSearchQuery(fenceDateInput.value);
  });

  function updateSearchQuery(dateStr) {
    if (!dateStr) return;
    const d = new Date(dateStr);
    const formatted = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    searchQueryEl.textContent = `before:${formatted}`;
  }

  // Save settings
  saveBtn.addEventListener('click', () => {
    const fenceDate = fenceDateInput.value;
    if (!fenceDate) {
      showStatus('Please select a fence date', 'error');
      return;
    }

    const mode = document.querySelector('input[name="mode"]:checked').value;

    chrome.storage.sync.set(
      {
        fenceDate: fenceDate,
        fenceTimestamp: new Date(fenceDate).getTime(),
        displayMode: mode,
        showBanner: showBannerCheck.checked,
        enabled: enabledCheck.checked,
      },
      () => {
        showStatus('Fence set! Reload Gmail to apply.', 'success');

        // Notify content script
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0] && tabs[0].url?.includes('mail.google.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'settingsUpdated' });
          }
        });
      }
    );
  });

  // Clear fence
  clearBtn.addEventListener('click', () => {
    chrome.storage.sync.remove(
      ['fenceDate', 'fenceTimestamp', 'displayMode', 'showBanner', 'enabled'],
      () => {
        fenceDateInput.value = '';
        showBannerCheck.checked = true;
        enabledCheck.checked = true;
        document.querySelector('input[name="mode"][value="dim"]').checked = true;
        showStatus('Fence removed. Reload Gmail.', 'info');

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0] && tabs[0].url?.includes('mail.google.com')) {
            chrome.tabs.sendMessage(tabs[0].id, { action: 'settingsUpdated' });
          }
        });
      }
    );
  });

  function showStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    setTimeout(() => {
      statusEl.className = 'status hidden';
    }, 3000);
  }
});
