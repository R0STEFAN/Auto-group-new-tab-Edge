document.addEventListener('DOMContentLoaded', () => {
    loadGroups();
    document.getElementById('clear-history-btn').addEventListener('click', clearHistory);
});

function loadGroups() {
    chrome.storage.local.get("closedGroups", (data) => {
        const container = document.getElementById("groups-container");
        const clearBtn = document.getElementById("clear-history-btn");
        
        container.innerHTML = "";

        const groups = data.closedGroups || [];

        if (groups.length === 0) {
            container.innerHTML = "<div class='empty-msg'>No closed groups</div>";
            if(clearBtn) clearBtn.style.display = 'none'; // Hide button if empty
            return;
        }

        if(clearBtn) clearBtn.style.display = 'block'; // Show button

        groups.forEach((group, index) => {
            const groupEl = document.createElement("div");
            groupEl.className = "group-item";

            // Header
            const header = document.createElement("div");
            header.className = "group-header";
            
            // Info part
            const info = document.createElement("div");
            info.className = "group-info";
            
            const dot = document.createElement("div");
            dot.className = "color-sub";
            dot.style.backgroundColor = getCssColor(group.color);
            
            const title = document.createElement("div");
            title.className = "group-title";
            title.textContent = group.title || "Untitled";
            title.title = group.title; // tooltip

            info.appendChild(dot);
            info.appendChild(title);

            // Restore Group Button
            const restoreBtn = document.createElement("button");
            restoreBtn.className = "btn-restore";
            restoreBtn.textContent = "Restore";
            restoreBtn.onclick = (e) => {
                e.stopPropagation(); // prevent accordion toggle
                restoreGroup(index);
            };

            header.appendChild(info);
            header.appendChild(restoreBtn);

            // Tab List
            const tabList = document.createElement("ul");
            tabList.className = "tab-list";
            
            group.tabs.forEach(tab => {
                const li = document.createElement("li");
                li.className = "tab-item";
                
                const tabName = document.createElement("div");
                tabName.className = "tab-title";
                tabName.textContent = tab.title || tab.url;
                tabName.title = tab.title;

                const restoreTabBtn = document.createElement("button");
                restoreTabBtn.className = "btn-icon";
                restoreTabBtn.textContent = "↗";
                restoreTabBtn.title = "Restore tab separately";
                restoreTabBtn.onclick = (e) => {
                    e.stopPropagation();
                    restoreTab(tab.url);
                };

                li.appendChild(tabName);
                li.appendChild(restoreTabBtn);
                tabList.appendChild(li);
            });

            // Accordion toggle
            header.onclick = () => {
                tabList.classList.toggle("open");
            };

            groupEl.appendChild(header);
            groupEl.appendChild(tabList);
            container.appendChild(groupEl);
        });
    });
}

function getCssColor(colorName) {
    const colors = {
        grey: "#5f6368",
        blue: "#1a73e8",
        red: "#d93025",
        yellow: "#f9ab00",
        green: "#1e8e3e",
        pink: "#e52592",
        purple: "#9334e6",
        cyan: "#12b5cb",
        orange: "#e8710a"
    };
    return colors[colorName] || "#808080";
}

function restoreGroup(index) {
    chrome.runtime.sendMessage({ action: "RESTORE_GROUP", index: index }, () => {
        window.close(); // Close popup after action
    });
}

function restoreTab(url) {
    chrome.tabs.create({ url: url });
}

function clearHistory() {
    if (confirm("Are you sure you want to clear the entire history of closed groups?")) {
        chrome.storage.local.remove("closedGroups", () => {
            loadGroups(); // Reload UI
        });
    }
}