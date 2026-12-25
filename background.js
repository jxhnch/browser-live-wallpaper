const opensOwnPage = /OPR\/|Firefox\//.test(navigator.userAgent);
const openPage = () => chrome.tabs.create(opensOwnPage ? { url: chrome.runtime.getURL("newtab.html") } : {});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") openPage();
});

chrome.action.onClicked.addListener(openPage);
