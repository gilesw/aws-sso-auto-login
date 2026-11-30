const AWS_LOGIN_PAGE_PATTERNS = [
    /^https:\/\/device\.sso\.[^./]+\.amazonaws\.com\//,
    /^https:\/\/[^./]+\.awsapps\.com\/start/,
    /^https:\/\/([^./]+\.)+signin\.aws\//,
];

// AWS CLI v2's local OAuth callback; the port is random per login.
const CALLBACK_PAGE_PATTERN = /^http:\/\/127\.0\.0\.1(:\d+)?\/oauth\/callback/;

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status !== 'complete' || !tab.url) return;

    let func;
    if (CALLBACK_PAGE_PATTERN.test(tab.url)) {
        func = closeTabOnCallbackSuccess;
    } else if (AWS_LOGIN_PAGE_PATTERNS.some(pattern => pattern.test(tab.url))) {
        func = approveLogin;
    } else {
        return;
    }

    chrome.scripting.executeScript({ target: { tabId }, func, args: [tabId] })
        .catch(error => console.error('Script injection failed:', error));
});

chrome.runtime.onMessage.addListener((message) => {
    if (message.action === 'closeTab') {
        chrome.tabs.remove(message.tabId);
    }
});

// Runs in the page, so it must be self-contained.
async function approveLogin(tabId) {
    // onUpdated can fire again on in-page navigation while a previous run is still polling.
    if (window.__awsSsoAutoLoginRunning) return;
    window.__awsSsoAutoLoginRunning = true;

    try {
        const verificationButton = await waitFor(() => document.getElementById('cli_verification_btn'));
        if (verificationButton) {
            verificationButton.click();
            console.log('Clicked cli_verification_btn');
        }

        const loginButton = await waitFor(() => document.getElementById('cli_login_button'));
        if (loginButton) {
            loginButton.click();
            console.log('Clicked cli_login_button');
            chrome.runtime.sendMessage({ action: 'closeTab', tabId });
            return;
        }

        const allowButton = await waitFor(findAllowButton, 5000);
        if (allowButton) {
            allowButton.click();
            console.log('Clicked Allow access button');

            // The device flow shows this alert; the PKCE flow instead redirects to the
            // localhost callback, which closeTabOnCallbackSuccess handles.
            const approved = await waitFor(() => document.querySelector('.awsui-context-alert')
                ?.textContent.toLowerCase().startsWith('request approved'), 5000);
            if (approved) {
                chrome.runtime.sendMessage({ action: 'closeTab', tabId });
            }
        }
    } catch (error) {
        console.error('An error occurred:', error);
    } finally {
        window.__awsSsoAutoLoginRunning = false;
    }

    function findAllowButton() {
        const byTestId = document.querySelector('button[data-testid="allow-access-button"]');
        if (byTestId?.textContent.toLowerCase().includes('allow')) return byTestId;

        return [...document.querySelectorAll('button')]
            .find(button => button.textContent.trim().toLowerCase() === 'allow access');
    }

    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async function waitFor(fn, timeout = 1500) {
        const startTime = Date.now();
        do {
            const result = fn();
            if (result) return result;
            await wait(100);
        } while (Date.now() - startTime < timeout);
    }
}

// Runs in the page, so it must be self-contained.
async function closeTabOnCallbackSuccess(tabId) {
    // The CLI's callback page unhides #success-message unless the URL has an "error" param.
    const startTime = Date.now();
    do {
        const successMessage = document.getElementById('success-message');
        if (successMessage && !successMessage.classList.contains('hidden')) {
            console.log('AWS SSO login succeeded, closing tab.');
            chrome.runtime.sendMessage({ action: 'closeTab', tabId });
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 200));
    } while (Date.now() - startTime < 5000);
}
