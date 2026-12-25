chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({});
});

chrome.action.onClicked.addListener(() => chrome.tabs.create({}));
