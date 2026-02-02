// Flag indicating we are currently restoring a group
let isRestoringGroup = false;
// Flag indicating we are creating a tab via Alt+2 (want it in current group)
let isCreatingInCurrentGroup = false;

// Listen for messages from Popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "RESTORE_GROUP") {
        restoreGroupByIndex(message.index);
        sendResponse({ status: "started" });
    }
});

// Listen for new tab creation event
chrome.tabs.onCreated.addListener((tab) => {
  // 1. If restoring a group (Alt+4) -> ignore
  if (isRestoringGroup) return;

  // 2. If creating in current group (Alt+2) -> ignore (logic in create callback)
  if (isCreatingInCurrentGroup) return;

  // Get fresh tab state
  chrome.tabs.get(tab.id, (freshTab) => {
    if (chrome.runtime.lastError) return;

    // If tab is already in a group (browser added it) - do nothing
    if (freshTab.groupId !== chrome.tabGroups.TAB_GROUP_ID_NONE) {
      return;
    }

    // For all other cases:
    // - Native "New Tab" button (+)
    // - Alt+1
    // - Link in new tab (Middle Click)
    // We create a new group. This strictly follows "tab without group -> new group".
    createNewGroup(freshTab);
  });
});

function createNewGroup(tab) {
    chrome.tabs.group({ tabIds: tab.id }, (newGroupId) => {
      if (chrome.runtime.lastError) {
        console.error("Error creating group:", chrome.runtime.lastError);
      }
    });
}

// Listen for tab updates (for group naming)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.groupId === chrome.tabGroups.TAB_GROUP_ID_NONE) return;

  if (changeInfo.status === 'complete' || changeInfo.title) {
    chrome.tabGroups.get(tab.groupId, (group) => {
        if (chrome.runtime.lastError) return;

        if (group.title && group.title.trim().length > 0) {
            return;
        }

        if (tab.url.startsWith("edge://") || tab.url.startsWith("chrome://") || tab.url.startsWith("about:")) {
          return;
        }
    
        let groupTitle = tab.title;
    
        try {
          const urlObj = new URL(tab.url);
          const host = urlObj.hostname.replace("www.", "");
          const searchParams = urlObj.searchParams;
    
          if ((host.includes("google") || host.includes("bing")) && searchParams.has("q")) {
             groupTitle = searchParams.get("q");
          } 
          
        } catch (e) {
          console.error("URL parsing error:", e);
        }
    
        if (groupTitle) {
            chrome.tabGroups.update(tab.groupId, { title: groupTitle });
        }
    });
  }
});

// Function to restore group by index in storage
function restoreGroupByIndex(index = 0) {
    chrome.storage.local.get("closedGroups", (data) => {
        const groups = data.closedGroups || [];
        if (groups.length <= index) return;

        const groupToRestore = groups[index];
        groups.splice(index, 1);
        chrome.storage.local.set({ closedGroups: groups });

        doRestore(groupToRestore);
    });
}

function doRestore(groupData) {
    isRestoringGroup = true;
    
    const promises = groupData.tabs.map(t => chrome.tabs.create({ url: t.url, active: false }));
    
    Promise.all(promises).then((createdTabs) => {
        const tabIds = createdTabs.map(t => t.id);
        
        if (tabIds.length > 0) {
            chrome.tabs.update(tabIds[0], { active: true });
        }

        chrome.tabs.group({ tabIds: tabIds }, (newGroupId) => {
            chrome.tabGroups.update(newGroupId, {
                title: groupData.title,
                color: groupData.color
            });
            
            setTimeout(() => {
                isRestoringGroup = false;
            }, 1000);
        });
    }).catch(() => {
        isRestoringGroup = false;
    });
}

// Handle hotkeys
chrome.commands.onCommand.addListener((command) => {
  if (command === "new-tab-no-group") {
    // Alt+1
    chrome.tabs.create({});
  } 
  else if (command === "new-tab-in-group") {
    // Alt+2
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0];
      if (currentTab) {
        // Set flag: this is OUR tab, we handle its grouping
        isCreatingInCurrentGroup = true;

        chrome.tabs.create({ 
            index: currentTab.index + 1, 
            openerTabId: currentTab.id 
        }, (newTab) => {
            // Unset flag
            setTimeout(() => { isCreatingInCurrentGroup = false; }, 300);

            if (chrome.runtime.lastError) return;
            // If parent was in a group, add child to it
            if (currentTab.groupId !== chrome.tabGroups.TAB_GROUP_ID_NONE) {
                 chrome.tabs.group({ groupId: currentTab.groupId, tabIds: newTab.id });
            }
        });
      }
    });
  }
  else if (command === "close-current-group") {
    // Alt+3
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentTab = tabs[0];
        if (!currentTab || currentTab.groupId === chrome.tabGroups.TAB_GROUP_ID_NONE) return;

        chrome.tabGroups.get(currentTab.groupId, (groupInfo) => {
            if (chrome.runtime.lastError) return;

            chrome.tabs.query({ groupId: currentTab.groupId }, (groupTabs) => {
                const newGroup = {
                    title: groupInfo.title,
                    color: groupInfo.color,
                    tabs: groupTabs.map(t => ({ url: t.url, title: t.title })),
                    timestamp: Date.now()
                };

                chrome.storage.local.get("closedGroups", (data) => {
                    let groups = data.closedGroups || [];
                    groups.unshift(newGroup);
                    if (groups.length > 20) groups = groups.slice(0, 20);
                    
                    chrome.storage.local.set({ closedGroups: groups }, () => {
                         const tabIds = groupTabs.map(t => t.id);
                         chrome.tabs.remove(tabIds);
                    });
                });
            });
        });
    });
  }
  else if (command === "restore-last-group") {
    // Alt+4
    restoreGroupByIndex(0);
  }
});