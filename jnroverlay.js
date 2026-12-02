console.log("JnrRanger Hosting Empower the World")
console.log("JnrRanger Hosting product: JnrOverlay")
let overlayState = 0;
let fpsCounterEnabled = false;
let cpsCounterEnabled = false;
let pingCounterEnabled = false;
let fpsCounterCorner = "top-right";
let metricsCounterElement = null;
let metricsAnimationFrame = null;
let fpsLastSampleTime = null;
let fpsFrameCount = 0;
let fpsValue = null;
let pingValue = null;
let pingTimer = null;
let pingRequestController = null;
let lastMetricsUpdate = 0;
const clickTimestamps = [];
const pingEndpoint = "https://ping.dragon-games.workers.dev/html.html";
const settingsStorageKey = "jnroverlay.settings.v1";
const notesStorageKey = "jnroverlay.notes.v1";
console.log("Adding configuration...")
const script = document.createElement('script');
script.src = 'https://cdn.jsdelivr.net/gh/iamverystupid1010-max/JnrOverlay/jnroverlay.const.js';
script.onload = () => {
    console.log("Configuration added");
    console.log("JnrOverlay Files Hosted by " + (JnrRangerHostingDeliveredByJnrDeliverCDN === "0" ? "Another Provider" : "JnrRangerDeliverCDN"));
    bootapp()
};
script.onerror = () => {
    console.error("Failed to load JnrOverlay configuration:", script.src);
};
document.head.appendChild(script)
function bootapp(){
    console.log("JnrOverlay keyboard shortcut installer function initialized")
    console.log("Installing JnrOverlay keyboard shortcuts...")
    loadOverlaySettings();
    document.addEventListener('keydown', (event) => {
        if (event.key === "Escape" && overlayState === 1) {
            event.preventDefault();
            closeOverlay();
            return;
        }
        if (event.shiftKey && event.key === "Tab") {
            event.preventDefault();
            overlaytoggle();
        }
    });
    document.addEventListener("click", (event) => {
        if (!cpsCounterEnabled) {
            return;
        }
        const overlayElement = document.getElementById("jnroverlay");
        if (!overlayElement || !event.composedPath().includes(overlayElement)) {
            clickTimestamps.push(window.performance.now());
        }
    });
    showShortcutNotification();
}
function showShortcutNotification() {
    const notification = document.createElement("div");
    notification.textContent = "Press Shift + Tab to open JnrOverlay";
    notification.setAttribute("role", "status");
    notification.setAttribute("aria-live", "polite");
    Object.assign(notification.style, {
        position: "fixed",
        right: "16px",
        bottom: "16px",
        zIndex: "2147483648",
        padding: "10px 14px",
        backgroundColor: "rgba(0, 0, 0, 0.86)",
        color: "#ffffff",
        fontFamily: "Arial, sans-serif",
        fontSize: "13px",
        lineHeight: "1.4",
        borderRadius: "4px",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.3)",
        pointerEvents: "none",
        opacity: "1",
        transition: "opacity 300ms ease"
    });
    document.body.appendChild(notification);

    window.setTimeout(() => {
        notification.style.opacity = "0";
        window.setTimeout(() => notification.remove(), 300);
    }, 4700);
}
function overlaytoggle(){
    console.log("JnrOverlay toggle function initialized")
    console.log("Toggling JnrOverlay...")
    if (overlayState === 0) {
    overlay("on");
    overlayState = 1;
    console.log("JnrOverlay turned on");
    } else {
    closeOverlay();
    console.log("JnrOverlay turned off");
    }
}
function closeOverlay() {
    overlay("off");
    overlayState = 0;
}
function isMetricEnabled(metric) {
    if (metric === "fps") return fpsCounterEnabled;
    if (metric === "cps") return cpsCounterEnabled;
    if (metric === "ping") return pingCounterEnabled;
    throw new Error(`Unknown metric: ${metric}`);
}
function loadOverlaySettings() {
    let serializedSettings;
    try {
        serializedSettings = window.localStorage.getItem(settingsStorageKey);
    } catch (error) {
        console.warn("JnrOverlay settings could not be loaded from local storage:", error);
        return;
    }
    if (!serializedSettings) {
        return;
    }

    let settings;
    try {
        settings = JSON.parse(serializedSettings);
    } catch (error) {
        console.warn("JnrOverlay settings in local storage are invalid JSON:", error);
        return;
    }
    if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
        console.warn("JnrOverlay settings in local storage have an invalid format.");
        return;
    }

    if (["top-left", "top-right", "bottom-left", "bottom-right"].includes(settings.fpsCounterCorner)) {
        fpsCounterCorner = settings.fpsCounterCorner;
    }
    if (settings.fpsCounterEnabled === true) {
        setMetricEnabled("fps", true, false);
    }
    if (settings.cpsCounterEnabled === true) {
        setMetricEnabled("cps", true, false);
    }
    if (settings.pingCounterEnabled === true) {
        setMetricEnabled("ping", true, false);
    }
}
function saveOverlaySettings() {
    const serializedSettings = JSON.stringify({
        fpsCounterEnabled,
        cpsCounterEnabled,
        pingCounterEnabled,
        fpsCounterCorner
    });
    try {
        window.localStorage.setItem(settingsStorageKey, serializedSettings);
    } catch (error) {
        console.warn("JnrOverlay settings could not be saved to local storage:", error);
    }
}
function setMetricEnabled(metric, enabled, persist = true) {
    if (metric === "fps") fpsCounterEnabled = enabled;
    else if (metric === "cps") cpsCounterEnabled = enabled;
    else if (metric === "ping") pingCounterEnabled = enabled;
    else throw new Error(`Unknown metric: ${metric}`);

    if (persist) {
        saveOverlaySettings();
    }
    if (metric === "fps" && enabled) {
        fpsLastSampleTime = null;
        fpsFrameCount = 0;
        fpsValue = null;
    }
    if (metric === "cps" && !enabled) {
        clickTimestamps.length = 0;
    }
    if (metric === "ping") {
        if (enabled) {
            pingValue = null;
            measurePing();
        } else {
            stopPingMeasurement();
        }
    }
    const hasEnabledMetrics = fpsCounterEnabled || cpsCounterEnabled || pingCounterEnabled;
    if (hasEnabledMetrics && !metricsCounterElement) {
        metricsCounterElement = document.createElement("div");
        metricsCounterElement.id = "jnroverlay-metrics";
        Object.assign(metricsCounterElement.style, {
            position: "fixed",
            top: "0",
            right: "auto",
            bottom: "auto",
            left: "auto",
            padding: "2px 4px",
            backgroundColor: "#000000",
            color: "#00ff00",
            fontFamily: "monospace",
            fontSize: "12px",
            fontWeight: "bold",
            lineHeight: "1",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: "2147483648"
        });
        document.body.appendChild(metricsCounterElement);
        positionMetricsCounter();
    }

    if (!hasEnabledMetrics && metricsCounterElement) {
        if (metricsAnimationFrame !== null) {
            window.cancelAnimationFrame(metricsAnimationFrame);
            metricsAnimationFrame = null;
        }
        metricsCounterElement.remove();
        metricsCounterElement = null;
        return;
    }

    if (hasEnabledMetrics && metricsAnimationFrame === null) {
        metricsAnimationFrame = window.requestAnimationFrame(updateMetricsCounter);
    }
}
async function measurePing() {
    if (!pingCounterEnabled) {
        return;
    }

    const controller = new AbortController();
    pingRequestController = controller;
    const startedAt = window.performance.now();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
        await fetch(`${pingEndpoint}?t=${Date.now()}`, {
            mode: "no-cors",
            cache: "no-store",
            signal: controller.signal
        });
        if (pingCounterEnabled && pingRequestController === controller) {
            pingValue = Math.round(window.performance.now() - startedAt);
        }
    } catch (error) {
        if (pingCounterEnabled && pingRequestController === controller) {
            pingValue = "ERR";
            console.warn("JnrOverlay ping request failed:", error);
        }
    } finally {
        window.clearTimeout(timeout);
        if (pingRequestController === controller) {
            pingRequestController = null;
            if (pingCounterEnabled) {
                pingTimer = window.setTimeout(measurePing, 1000);
            }
        }
    }
}
function stopPingMeasurement() {
    if (pingTimer !== null) {
        window.clearTimeout(pingTimer);
        pingTimer = null;
    }
    if (pingRequestController) {
        pingRequestController.abort();
        pingRequestController = null;
    }
    pingValue = null;
}
function positionMetricsCounter() {
    if (!metricsCounterElement) {
        return;
    }

    metricsCounterElement.style.top = "auto";
    metricsCounterElement.style.right = "auto";
    metricsCounterElement.style.bottom = "auto";
    metricsCounterElement.style.left = "auto";
    const [vertical, horizontal] = fpsCounterCorner.split("-");
    metricsCounterElement.style[vertical] = "0";
    metricsCounterElement.style[horizontal] = "0";
}
function updateMetricsCounter(timestamp) {
    metricsAnimationFrame = null;
    if (!metricsCounterElement) {
        return;
    }

    if (fpsCounterEnabled) {
        if (fpsLastSampleTime === null) {
            fpsLastSampleTime = timestamp;
        }
        fpsFrameCount += 1;
        const elapsed = timestamp - fpsLastSampleTime;
        if (elapsed >= 1000) {
            fpsValue = Math.round(fpsFrameCount * 1000 / elapsed);
            fpsFrameCount = 0;
            fpsLastSampleTime = timestamp;
        }
    }

    if (timestamp - lastMetricsUpdate >= 250) {
        const values = [];
        if (fpsCounterEnabled) values.push(`${fpsValue === null ? "--" : fpsValue} FPS`);
        if (cpsCounterEnabled) {
            while (clickTimestamps.length && clickTimestamps[0] < timestamp - 1000) {
                clickTimestamps.shift();
            }
            values.push(`${clickTimestamps.length} CPS`);
        }
        if (pingCounterEnabled) {
            values.push(`PING ${pingValue === null ? "--" : typeof pingValue === "number" ? `${pingValue} ms` : pingValue}`);
        }
        metricsCounterElement.textContent = values.join("  ");
        lastMetricsUpdate = timestamp;
    }

    if (fpsCounterEnabled || cpsCounterEnabled || pingCounterEnabled) {
        metricsAnimationFrame = window.requestAnimationFrame(updateMetricsCounter);
    }
}
function stopAllMetrics() {
    setMetricEnabled("fps", false, false);
    setMetricEnabled("cps", false, false);
    setMetricEnabled("ping", false, false);
}
function updateAboutPanel(aboutPanel) {
    const setInfo = (name, value) => {
        aboutPanel.querySelector(`[data-info="${name}"]`).textContent = value;
    };
    const logicalCores = navigator.hardwareConcurrency;
    const deviceMemory = navigator.deviceMemory;
    const heapMemory = window.performance.memory;
    const browserBrands = navigator.userAgentData && navigator.userAgentData.brands;
    const browserName = browserBrands
        ? browserBrands.filter((brand) => brand.brand !== "Not A Brand").map((brand) => `${brand.brand} ${brand.version}`).join(", ")
        : navigator.userAgent;
    const platform = navigator.userAgentData
        ? navigator.userAgentData.platform
        : navigator.platform;

    setInfo("cpu", logicalCores ? `${logicalCores} logical processors` : "Not reported by browser");
    setInfo("device-memory", typeof deviceMemory === "number" ? `About ${deviceMemory} GB` : "Not reported by browser");
    setInfo("heap-memory", heapMemory && Number.isFinite(heapMemory.usedJSHeapSize)
        ? `${(heapMemory.usedJSHeapSize / 1048576).toFixed(1)} MB used by this page`
        : "Not exposed by this browser");
    setInfo("screen", `${screen.width} x ${screen.height} CSS px`);
    setInfo("viewport", `${window.innerWidth} x ${window.innerHeight} CSS px`);
    setInfo("pixel-ratio", `${window.devicePixelRatio || 1}x`);
    setInfo("platform", platform || "Not reported by browser");
    setInfo("browser", browserName || "Not reported by browser");
    setInfo("language", navigator.language || "Not reported by browser");
}
function overlay(state) {
    console.log(`JnrOverlay ${state}`);
    if (state === "on") {
        const overlay = document.createElement("div");
        overlay.id = "jnroverlay";
        const overlayContent = overlay.attachShadow({ mode: "open" });
        document.body.appendChild(overlay);
        overlayContent.innerHTML = `<style>
  :host,
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    user-select: none;
  }

  :host {
    position: fixed;
    inset: 0;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    isolation: isolate;
    z-index: 2147483647;
  }

  .overlay-backdrop {
    position: absolute;
    inset: 0;
    background: rgba(8, 14, 24, 0.16);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    z-index: 0;
  }

  :host {
    --gui-blue: rgba(29, 60, 99, 0.92);
  }

  /* Main Container */
  .main-container {
    flex: 1;
    min-height: 0;
    width: 100%;
    display: flex;
    align-items: stretch;
    position: relative;
    z-index: 1;
    padding-left: 0;
  }

  /* Left Navigation Sidebar */
  .left-sidebar {
    width: 215px;
    flex: 0 0 215px;
    padding-top: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    z-index: 5;
    background: var(--gui-blue);
  }

  .overlay-title {
    height: 71px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 0 18px;
    color: #ffffff;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.3px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  }

  .overlay-subtitle {
    margin-top: 2px;
    color: #b8c6d4;
    font-size: 9px;
    font-weight: 500;
    letter-spacing: 0.2px;
  }

  .nav-item {
    height: 40px;
    display: flex;
    align-items: center;
    padding: 0 18px;
    gap: 14px;
    color: #b8c6d4;
    font-size: 13.5px;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    white-space: nowrap;
    overflow: hidden;
  }

  .back-button {
    width: 100%;
    margin-top: auto;
    border: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    background: transparent;
    font-family: inherit;
    text-align: left;
  }

  .nav-item:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.08);
  }

  .nav-item.active {
    background: linear-gradient(90deg, #326096 0%, #3d75b5 100%);
    color: #ffffff;
    font-weight: 600;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
  }

  .nav-icon {
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    opacity: 0.9;
  }

  /* Right Content Area (Controller Status) */
  .right-area {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-bottom: 30px;
  }

  .settings-panel {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: 24px;
    padding: clamp(20px, 4vw, 48px);
    overflow-y: auto;
    background: var(--gui-blue);
    border-left: 1px solid rgba(255, 255, 255, 0.12);
  }

  .settings-panel[hidden] {
    display: none;
  }

  .device-info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
    gap: 14px;
  }

  .device-info-card {
    min-width: 0;
    align-items: flex-start;
  }

  .device-info-card p {
    margin-top: 8px;
    color: #b8c6d4;
    font-size: 13px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .settings-heading h1 {
    font-size: 24px;
    font-weight: 700;
  }

  .settings-heading p,
  .settings-description {
    margin-top: 8px;
    color: #b8c6d4;
    font-size: 13px;
    line-height: 1.5;
  }

  .settings-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 20px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
  }

  .settings-card h2 {
    font-size: 15px;
    font-weight: 600;
  }

  .settings-toggle {
    min-width: 64px;
    padding: 9px 14px;
    border: 1px solid rgba(255, 255, 255, 0.28);
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.28);
    color: #ffffff;
    font: inherit;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .settings-toggle[aria-checked="true"] {
    background: #326096;
    border-color: #75a9e3;
  }

  .settings-toggle:focus-visible {
    outline: 2px solid #ffffff;
    outline-offset: 3px;
  }

  .settings-select {
    min-width: 120px;
    padding: 9px 12px;
    border: 1px solid rgba(255, 255, 255, 0.28);
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.28);
    color: #ffffff;
    font: inherit;
    font-size: 12px;
  }

  .settings-select option {
    background: #1d3c63;
    color: #ffffff;
  }

  .notes-editor {
    flex: 1;
    width: 100%;
    min-height: 180px;
    padding: 16px;
    resize: vertical;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.24);
    color: #ffffff;
    font: inherit;
    font-size: 14px;
    line-height: 1.6;
    user-select: text;
    -webkit-user-select: text;
  }

  .notes-editor:focus-visible {
    outline: 2px solid #75a9e3;
    outline-offset: 2px;
  }

  .notes-status {
    color: #b8c6d4;
    font-size: 12px;
  }

  .controller-graphic {
    width: 245px;
    height: 165px;
    margin-bottom: 14px;
    opacity: 0.92;
  }

  .controller-status-text {
    font-size: 15.5px;
    font-weight: 600;
    color: #ffffff;
    letter-spacing: 0.2px;
  }

  /* Bottom Bar */
  .bottom-bar {
    height: 48px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 28px;
    z-index: 10;
    background: var(--gui-blue);
  }

  .steam-menu-hint {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
    font-weight: 700;
    color: #a9b8c7;
    letter-spacing: 0.6px;
  }

  .steam-pill {
    background-color: #d6e2ee;
    color: #101923;
    font-size: 9px;
    font-weight: 900;
    padding: 3px 9px;
    border-radius: 10px;
    letter-spacing: 0.5px;
  }

  .button-prompts {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .prompt {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 10px;
    font-weight: 700;
    color: #d0dce8;
    letter-spacing: 0.6px;
  }

  .btn-circle {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background-color: #e6eef7;
    color: #0e1621;
    font-size: 10px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
  <div class="overlay-backdrop" data-action="dismiss-overlay"></div>
  <div class="main-container">
    <div class="left-sidebar">
      <div class="overlay-title">
        JnrOverlay
        <span class="overlay-subtitle">by JnrRanger Hosting</span>
      </div>

      <div class="nav-item" data-action="open-settings">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
          </svg>
        </div>
        <span>Settings</span>
      </div>
      <div class="nav-item" data-action="open-notes">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <path d="M14 2v6h6M8 13h8M8 17h8"/>
          </svg>
        </div>
        <span>Notes</span>
      </div>
      <div class="nav-item" data-action="open-about">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        </div>
        <span>About</span>
      </div>
      <div class="nav-item" data-action="open-info">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M11 17h2v-6h-2v6zm1-15C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-11h2V7h-2v2z"/>
          </svg>
        </div>
        <span>Info</span>
      </div>
      <div class="nav-item" data-action="close-app">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
            <path d="M18.36 6.64A9 9 0 1 1 5.64 6.64"/>
            <path d="M12 2v10"/>
          </svg>
        </div>
        <span>Close App</span>
      </div>
      <button class="nav-item back-button" type="button" data-action="back">
        <div class="nav-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5"/>
            <path d="m12 19-7-7 7-7"/>
          </svg>
        </div>
        <span>Back</span>
      </button>
    </div>
    <section class="settings-panel" data-panel="settings" hidden aria-labelledby="settings-title">
      <header class="settings-heading">
        <h1 id="settings-title">Settings</h1>
        <p>Customize your JnrOverlay experience.</p>
      </header>
      <div class="settings-card">
        <div>
          <h2>FPS Counter</h2>
          <p class="settings-description">Show the page frame rate in the counter.</p>
        </div>
        <button class="settings-toggle" type="button" data-metric="fps" role="switch" aria-checked="${fpsCounterEnabled}">
          ${fpsCounterEnabled ? "ON" : "OFF"}
        </button>
      </div>
      <div class="settings-card">
        <div>
          <h2>Clicks per second</h2>
          <p class="settings-description">Count clicks on the website, excluding overlay controls.</p>
        </div>
        <button class="settings-toggle" type="button" data-metric="cps" role="switch" aria-checked="${cpsCounterEnabled}">
          ${cpsCounterEnabled ? "ON" : "OFF"}
        </button>
      </div>
      <div class="settings-card">
        <div>
          <h2>Ping</h2>
          <p class="settings-description">HTTP response time from ping.dragon-games.workers.dev. Updates every 1 seconds; this is not ICMP ping.</p>
        </div>
        <button class="settings-toggle" type="button" data-metric="ping" role="switch" aria-checked="${pingCounterEnabled}">
          ${pingCounterEnabled ? "ON" : "OFF"}
        </button>
      </div>
      <div class="settings-card">
        <div>
          <h2>Counter Corner</h2>
          <p class="settings-description">Choose where enabled metrics are pinned.</p>
        </div>
        <select class="settings-select" data-action="fps-corner" aria-label="Metrics counter corner">
          <option value="top-left">Top left</option>
          <option value="top-right">Top right</option>
          <option value="bottom-left">Bottom left</option>
          <option value="bottom-right">Bottom right</option>
        </select>
      </div>
    </section>
    <section class="settings-panel" data-panel="notes" hidden aria-labelledby="notes-title">
      <header class="settings-heading">
        <h1 id="notes-title">Notes</h1>
        <p>Your notes are saved in this browser on this device.</p>
      </header>
      <textarea class="notes-editor" aria-label="Your notes" placeholder="Write something to remember..."></textarea>
      <p class="notes-status" role="status" aria-live="polite">Notes are stored locally in this browser.</p>
    </section>
    <section class="settings-panel" data-panel="about" hidden aria-labelledby="about-title">
      <header class="settings-heading">
        <h1 id="about-title">About this device</h1>
        <p>Information reported by this browser. Values may be limited for privacy.</p>
      </header>
      <div class="device-info-grid">
        <div class="settings-card device-info-card">
          <div>
            <h2>CPU</h2>
            <p>Logical processor count; CPU model and total CPU usage are not exposed.</p>
            <p data-info="cpu">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Approx. device RAM</h2>
            <p>Browser estimate, not current system RAM usage.</p>
            <p data-info="device-memory">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Page memory</h2>
            <p>JavaScript heap used by this page, when available.</p>
            <p data-info="heap-memory">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Screen</h2>
            <p data-info="screen">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Browser viewport</h2>
            <p data-info="viewport">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Pixel ratio</h2>
            <p data-info="pixel-ratio">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Platform</h2>
            <p data-info="platform">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Browser</h2>
            <p data-info="browser">Loading...</p>
          </div>
        </div>
        <div class="settings-card device-info-card">
          <div>
            <h2>Language</h2>
            <p data-info="language">Loading...</p>
          </div>
        </div>
      </div>
    </section>
    <section class="settings-panel" data-panel="info" hidden aria-labelledby="info-title">
      <header class="settings-heading">
        <h1 id="info-title">Info</h1>
        <p>JnrOverlay is an app by JnrRanger Hosting that adds features to apps that are already built.</p>
      </header>
    </section>
  </div>
`
        const settingsPanel = overlayContent.querySelector('[data-panel="settings"]');
        const notesPanel = overlayContent.querySelector('[data-panel="notes"]');
        const aboutPanel = overlayContent.querySelector('[data-panel="about"]');
        const infoPanel = overlayContent.querySelector('[data-panel="info"]');
        const notesEditor = overlayContent.querySelector(".notes-editor");
        const notesStatus = overlayContent.querySelector(".notes-status");
        try {
            notesEditor.value = window.localStorage.getItem(notesStorageKey) || "";
        } catch (error) {
            notesStatus.textContent = "Browser storage is unavailable; notes cannot be saved.";
            console.warn("JnrOverlay notes could not be loaded from local storage:", error);
        }
        const showPanel = (panel) => {
            const shouldShow = panel.hidden;
            settingsPanel.hidden = true;
            notesPanel.hidden = true;
            aboutPanel.hidden = true;
            infoPanel.hidden = true;
            panel.hidden = !shouldShow;
        };
        overlayContent.querySelector('[data-action="open-settings"]').addEventListener("click", () => {
            showPanel(settingsPanel);
        });
        overlayContent.querySelector('[data-action="open-notes"]').addEventListener("click", () => {
            showPanel(notesPanel);
            notesEditor.focus();
        });
        notesEditor.addEventListener("input", () => {
            try {
                window.localStorage.setItem(notesStorageKey, notesEditor.value);
                notesStatus.textContent = "Saved locally in this browser.";
            } catch (error) {
                notesStatus.textContent = "Could not save notes. Check browser storage permissions.";
                console.warn("JnrOverlay notes could not be saved to local storage:", error);
            }
        });
        overlayContent.querySelector('[data-action="open-about"]').addEventListener("click", () => {
            showPanel(aboutPanel);
            updateAboutPanel(aboutPanel);
        });
        overlayContent.querySelector('[data-action="open-info"]').addEventListener("click", () => {
            showPanel(infoPanel);
        });

        overlayContent.querySelector('[data-action="dismiss-overlay"]').addEventListener("click", () => {
            closeOverlay();
        });

        overlayContent.querySelector('[data-action="back"]').addEventListener("click", closeOverlay);

        overlayContent.querySelectorAll("[data-metric]").forEach((toggle) => {
            const metric = toggle.dataset.metric;
            toggle.addEventListener("click", () => {
                setMetricEnabled(metric, !isMetricEnabled(metric));
                toggle.textContent = isMetricEnabled(metric) ? "ON" : "OFF";
                toggle.setAttribute("aria-checked", String(isMetricEnabled(metric)));
            });
        });

        const fpsCornerSelect = overlayContent.querySelector('[data-action="fps-corner"]');
        fpsCornerSelect.value = fpsCounterCorner;
        fpsCornerSelect.addEventListener("change", () => {
            fpsCounterCorner = fpsCornerSelect.value;
            positionMetricsCounter();
            saveOverlaySettings();
        });

        overlayContent.querySelector('[data-action="close-app"]').addEventListener("click", () => {
            stopAllMetrics();
            overlayState = 0;
            document.documentElement.replaceChildren();
        });
    } else {
        const overlay = document.getElementById("jnroverlay");
        if (overlay) {
            overlay.remove();
        }
    }

}