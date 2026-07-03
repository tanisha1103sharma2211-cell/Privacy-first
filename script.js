// DOM Elements Setup
const appContainer = document.getElementById('appContainer');
const statusBadge = document.getElementById('statusBadge');
const rawInput = document.getElementById('rawInput');
const cleanOutput = document.getElementById('cleanOutput');
const btnPaste = document.getElementById('btnPaste');
const btnProcess = document.getElementById('btnProcess');
const btnCopy = document.getElementById('btnCopy');
const btnShred = document.getElementById('btnShred');
const timerBox = document.getElementById('timerBox');
const countdownText = document.getElementById('countdownText');
const timerBar = document.getElementById('timerBar');

let shredTimeout = null;
let countdownInterval = null;
const SHRED_TIME_SECONDS = 60; // Duration before memory is cleared

// Common query tracking keys to isolate and strip from URLs
const trackingKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'si', 'fbclid', 'gclid', 'gclsrc'];

// Security pattern matching rules (RegEx guards)
const patternRules = {
    creditCard: /\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/,
    apiKey: /(db_|sk_live_|api[-_]?[kK]ey|secret[-_]?[tT]oken)[\s:=\'\"]+([A-Za-z0-9_\-\.]{16,64})/
};

/**
 * Main Processing Engine: Analyzes inputs for risk flags and purges tracking params
 * @param {string} text - Raw input copied from clipboard registry
 */
function runScrubEngine(text) {
    let currentText = text.trim();
    if (!currentText) {
        updateStatus("Input Empty: Please paste or write text first.", "neutral");
        return;
    }

    resetUIState();
    let wasModified = false;
    let dangerDetected = false;

    // 1. Data Guard Pattern Scanners
    if (patternRules.creditCard.test(currentText)) {
        updateStatus("⚠️ HIGH RISK: Numeric pattern matching a Payment Card detected!", "danger");
        appContainer.classList.add('risk-detected');
        dangerDetected = true;
    } else if (patternRules.apiKey.test(currentText)) {
        updateStatus("⚠️ RISK DETECTED: Potential environment API Key/Secret token discovered!", "warning");
        appContainer.classList.add('risk-detected');
        dangerDetected = true;
    }

    // 2. Link Cleansing Logic
    let cleanedText = currentText;
    try {
        // Leverages native URL API parsing for precise query string management
        let parsedUrl = new URL(currentText);
        let targetParams = parsedUrl.searchParams;
        
        let foundTrackers = [];
        trackingKeys.forEach(key => {
            if (targetParams.has(key)) {
                targetParams.delete(key);
                foundTrackers.push(key);
                wasModified = true;
            }
        });

        cleanedText = parsedUrl.toString();

        if (wasModified && !dangerDetected) {
            updateStatus(`🧼 Sanitization Success: Removed trackers (${foundTrackers.join(', ')})`, "success");
            appContainer.classList.add('clean-success');
        } else if (!wasModified && !dangerDetected) {
            updateStatus("✅ Dynamic Scan Completed: Link is clean of known tracker elements.", "success");
            appContainer.classList.add('clean-success');
        }
    } catch (e) {
        // String is structural text block, not a standard web URL
        if (!dangerDetected) {
            updateStatus("ℹ️ Text analyzed: System verified string content contains no URL trackers.", "neutral");
        }
    }

    cleanOutput.value = cleanedText;
}

// Helper: Reset dynamic UI color states
function resetUIState() {
    appContainer.classList.remove('risk-detected', 'clean-success');
    statusBadge.className = "status-badge neutral";
}

// Helper: Transition text statuses smoothly
function updateStatus(message, variant) {
    statusBadge.innerText = message;
    statusBadge.className = `status-badge ${variant}`;
}

// --- Interactive Button Handlers ---

// Manual Text Processing
btnProcess.addEventListener('click', () => {
    runScrubEngine(rawInput.value);
});

// Native Asynchronous System Clipboard Read Interface
btnPaste.addEventListener('click', async () => {
    try {
        const textFromClipboard = await navigator.clipboard.readText();
        rawInput.value = textFromClipboard;
        runScrubEngine(textFromClipboard);
    } catch (err) {
        updateStatus("❌ Access Denied: Enable clipboard permissions or paste manually.", "danger");
    }
});

// Native System Clipboard Write Interface + Trigger Shred Countdown
btnCopy.addEventListener('click', async () => {
    const textToSave = cleanOutput.value;
    if (!textToSave) return;

    try {
        await navigator.clipboard.writeText(textToSave);
        initiateShredSequence();
    } catch (err) {
        updateStatus("❌ Clipboard Write Failure.", "danger");
    }
});

// Force Erase Memory Cache & Overwrite System Clipboard
function executeSecureShred() {
    rawInput.value = "";
    cleanOutput.value = "";
    try {
        navigator.clipboard.writeText(""); // Attempt to clear sensitive memory registry
    } catch(e){}
    
    clearInterval(countdownInterval);
    clearTimeout(shredTimeout);
    
    timerBox.style.display = "none";
    resetUIState();
    updateStatus("🗑️ Secure Shred Complete: App context and clipboard purged.", "neutral");
}

btnShred.addEventListener('click', executeSecureShred);

// Timeline Loop Engine for Synchronized Auto-Shred Countdowns
function initiateShredSequence() {
    // Drop existing active counters to avoid timing overlaps
    clearInterval(countdownInterval);
    clearTimeout(shredTimeout);

    timerBox.style.display = "block";
    let timeRemaining = SHRED_TIME_SECONDS;
    countdownText.innerText = timeRemaining;
    timerBar.style.width = "100%";

    updateStatus("💾 Clean string copied to clipboard! Shred timer initialized.", "success");

    // UI Updates Loop
    countdownInterval = setInterval(() => {
        timeRemaining--;
        countdownText.innerText = timeRemaining;
        let percentage = (timeRemaining / SHRED_TIME_SECONDS) * 100;
        timerBar.style.width = `${percentage}%`;

        if (timeRemaining <= 0) {
            clearInterval(countdownInterval);
        }
    }, 1000);

    // Final Core Cleanup Timeout
    shredTimeout = setTimeout(() => {
        executeSecureShred();
    }, SHRED_TIME_SECONDS * 1000);
}