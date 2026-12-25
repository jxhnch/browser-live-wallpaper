const isOpera = /OPR\//.test(navigator.userAgent);
const opensOwnPage = isOpera || /Firefox\//.test(navigator.userAgent);
const pageUrl = chrome.runtime.getURL("newtab.html");
const openPage = () => chrome.tabs.create(opensOwnPage ? { url: pageUrl } : {});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") openPage();
});

chrome.action.onClicked.addListener(openPage);

if (isOpera) {
  const startPage = /^(chrome|opera|browser):\/\/startpage(shared)?\/?$/;
  const replaceStartPage = (tab) => {
    if (tab.incognito || !startPage.test(tab.pendingUrl || tab.url || "")) return;
    chrome.tabs.update(tab.id, { url: pageUrl }).catch(() => {});
  };
  chrome.tabs.onCreated.addListener(replaceStartPage);
  chrome.tabs.onUpdated.addListener((id, change, tab) => {
    if (change.url) replaceStartPage(tab);
  });
  chrome.runtime.onStartup.addListener(async () => (await chrome.tabs.query({})).forEach(replaceStartPage));
}
