chrome.runtime.onMessage.addListener((message, sender) => {
    if (message.action === 'closeTab' && sender.tab?.id !== undefined) {
        chrome.tabs.remove(sender.tab.id);
    }
});
