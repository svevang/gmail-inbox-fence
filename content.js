(() => {
  'use strict';

  let settings = {
    fenceTimestamp: null,
    fenceDate: null,
    displayMode: 'dim',
    showBanner: true,
    enabled: true,
  };

  const FENCE_CLASSES = ['inbox-fence-dim', 'inbox-fence-hide'];
  const BANNER_ID = 'inbox-fence-banner';

  // ── Load settings ──────────────────────────────────────────
  function loadSettings(callback) {
    chrome.storage.sync.get(
      ['fenceTimestamp', 'fenceDate', 'displayMode', 'showBanner', 'enabled'],
      (data) => {
        settings.fenceTimestamp = data.fenceTimestamp || null;
        settings.fenceDate = data.fenceDate || null;
        settings.displayMode = data.displayMode || 'dim';
        settings.showBanner = data.showBanner !== undefined ? data.showBanner : true;
        settings.enabled = data.enabled !== undefined ? data.enabled : true;
        if (callback) callback();
      }
    );
  }

  // ── Parse date from Gmail row ──────────────────────────────
  function parseDateFromRow(row) {
    // Gmail puts the date in a <td> with class "xW", inside a <span> with a title attribute
    // The title looks like: "Sat, Feb 8, 2025, 3:45 PM"
    const dateCell = row.querySelector('td.xW span[title]');
    if (dateCell) {
      const title = dateCell.getAttribute('title');
      if (title) {
        const parsed = new Date(title);
        if (!isNaN(parsed.getTime())) {
          return parsed.getTime();
        }
      }
    }

    // Fallback: look for any <span> with a title that looks like a date inside the row
    const spans = row.querySelectorAll('span[title]');
    for (const span of spans) {
      const title = span.getAttribute('title');
      if (title && /\d{4}/.test(title)) {
        const parsed = new Date(title);
        if (!isNaN(parsed.getTime())) {
          return parsed.getTime();
        }
      }
    }

    // Another fallback: Gmail sometimes uses <td class="xW"> with an inner <span> 
    // whose text content is the short date, and the title is the full date
    const altDateCell = row.querySelector('td:last-child span');
    if (altDateCell) {
      const title = altDateCell.getAttribute('title');
      if (title) {
        const parsed = new Date(title);
        if (!isNaN(parsed.getTime())) {
          return parsed.getTime();
        }
      }
    }

    return null;
  }

  // ── Process email rows ─────────────────────────────────────
  function processRows() {
    if (!settings.enabled || !settings.fenceTimestamp) {
      clearAllFenceClasses();
      removeBanner();
      return;
    }

    // Gmail inbox rows are <tr> elements within the main table
    const rows = document.querySelectorAll('tr');
    let fencedCount = 0;
    let postFenceCount = 0;

    rows.forEach((row) => {
      // Skip rows that don't look like email rows (no checkbox, no sender, etc.)
      if (!row.querySelector('td.oZ-x3') && !row.querySelector('td.apU') && !row.querySelector('div[role="checkbox"]')) {
        return;
      }

      const timestamp = parseDateFromRow(row);
      if (timestamp === null) return;

      // Remove existing fence classes
      FENCE_CLASSES.forEach((cls) => row.classList.remove(cls));

      if (timestamp < settings.fenceTimestamp) {
        // This email is before the fence
        const fenceClass = `inbox-fence-${settings.displayMode}`;
        row.classList.add(fenceClass);
        fencedCount++;
      } else {
        postFenceCount++;
      }
    });

    // Update or create banner
    if (settings.showBanner) {
      updateBanner(fencedCount, postFenceCount);
    } else {
      removeBanner();
    }
  }

  // ── Clear fence classes ────────────────────────────────────
  function clearAllFenceClasses() {
    FENCE_CLASSES.forEach((cls) => {
      document.querySelectorAll(`.${cls}`).forEach((el) => {
        el.classList.remove(cls);
      });
    });
  }

  // ── Banner management ──────────────────────────────────────
  function updateBanner(fencedCount, postFenceCount) {
    let banner = document.getElementById(BANNER_ID);

    // Insert banner BEFORE Gmail's main content, not inside it
    // This avoids breaking Gmail's event delegation for clicks
    const mainArea = document.querySelector('div[role="main"]');
    if (!mainArea) return;

    if (!banner) {
      banner = document.createElement('div');
      banner.id = BANNER_ID;
      banner.className = 'inbox-fence-banner';

      // Detect dark theme
      const bg = window.getComputedStyle(document.body).backgroundColor;
      if (bg && isDark(bg)) {
        banner.classList.add('dark-theme');
      }

      // Insert before the main area, not inside it
      mainArea.parentElement.insertBefore(banner, mainArea);
    }

    const fenceDateFormatted = formatFenceDate();
    const isZero = postFenceCount === 0;

    banner.innerHTML = `
      <div class="inbox-fence-banner-left">
        <div class="inbox-fence-banner-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 3v18h18"/>
            <path d="M7 16l4-8 4 4 5-10"/>
          </svg>
        </div>
        <div class="inbox-fence-banner-text">
          <span class="inbox-fence-banner-title">Fence active since ${fenceDateFormatted}</span>
          <span class="inbox-fence-banner-sub">${fencedCount} email${fencedCount !== 1 ? 's' : ''} fenced off · ${settings.displayMode} mode</span>
        </div>
      </div>
      <div class="inbox-fence-banner-stats">
        ${
          isZero
            ? `<span class="inbox-fence-zero">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Inbox Zero!
              </span>`
            : `<span><strong>${postFenceCount}</strong> to go</span>`
        }
      </div>
    `;
  }

  function removeBanner() {
    const banner = document.getElementById(BANNER_ID);
    if (banner) banner.remove();
  }

  function formatFenceDate() {
    if (!settings.fenceDate) return 'Unknown';
    const d = new Date(settings.fenceDate);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function isDark(bgColor) {
    const match = bgColor.match(/\d+/g);
    if (!match || match.length < 3) return false;
    const [r, g, b] = match.map(Number);
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  }

  // ── Debounced processing ───────────────────────────────────
  let debounceTimer = null;
  function debouncedProcess() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(processRows, 300);
  }

  // ── MutationObserver for Gmail's dynamic content ───────────
  function startObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === 1 && (node.tagName === 'TR' || node.querySelector?.('tr'))) {
              shouldProcess = true;
              break;
            }
          }
        }
        if (shouldProcess) break;
      }
      if (shouldProcess) {
        debouncedProcess();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  // ── Listen for settings updates from popup ─────────────────
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'settingsUpdated') {
      loadSettings(() => {
        clearAllFenceClasses();
        removeBanner();
        processRows();
      });
    }
  });

  // ── Initialize ─────────────────────────────────────────────
  function init() {
    loadSettings(() => {
      // Wait a bit for Gmail to fully render
      setTimeout(() => {
        processRows();
        startObserver();
      }, 1500);

      // Re-process less aggressively — the MutationObserver handles most updates
      setInterval(processRows, 15000);
    });
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
