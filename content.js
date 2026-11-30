const clicked = new WeakSet();
let closing = false;
let checkScheduled = false;

const isCallbackPage = location.hostname === '127.0.0.1';

function closeTab() {
    if (closing) return;
    closing = true;
    chrome.runtime.sendMessage({ action: 'closeTab' });
}

function click(button, label) {
    if (!button || button.disabled || clicked.has(button)) return false;
    clicked.add(button);
    button.click();
    console.log(`AWS SSO Auto Login: clicked ${label}`);
    return true;
}

function buttonWithText(text) {
    return [...document.querySelectorAll('button')]
        .find(button => button.textContent.trim().toLowerCase() === text);
}

function findAllowButton() {
    const byTestId = document.querySelector('button[data-testid="allow-access-button"]');
    if (byTestId?.textContent.toLowerCase().includes('allow')) return byTestId;
    return buttonWithText('allow access');
}

function checkCallbackPage() {
    // The CLI's callback page unhides #success-message unless the URL has an "error" param.
    const successMessage = document.getElementById('success-message');
    if (successMessage && !successMessage.classList.contains('hidden')) {
        closeTab();
    }
}

function checkLoginPage() {
    click(document.getElementById('cli_verification_btn'), 'cli_verification_btn');

    if (click(document.getElementById('cli_login_button'), 'cli_login_button')) {
        closeTab();
        return;
    }

    // signin.aws device-code confirmation page.
    click(buttonWithText('confirm and continue'), 'Confirm and continue');

    click(findAllowButton(), 'Allow access');

    // Shown after approval in the device-code flow; the PKCE flow redirects to the callback page instead.
    const alert = document.querySelector('.awsui-context-alert');
    if (alert?.textContent.trim().toLowerCase().startsWith('request approved')) {
        closeTab();
    }
}

function check() {
    checkScheduled = false;
    if (closing) return;
    if (isCallbackPage) checkCallbackPage();
    else checkLoginPage();
}

function scheduleCheck() {
    if (checkScheduled) return;
    checkScheduled = true;
    setTimeout(check, 50);
}

// The sign-in pages are single-page apps that swap screens without a navigation.
new MutationObserver(scheduleCheck).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'disabled'],
});
check();
