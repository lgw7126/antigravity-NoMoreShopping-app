// Config & App State
let state = {
  items: [],
  totalTax: 0,
  totalGuarded: 0,
  simulationMode: false,
  taxHistory: [] // To store details of expired/kept items for receipt
};

// Funny Placeholders
const funnyPlaceholders = [
  "박스 뜯지도 않은 정체불명의 택배 📦",
  "지름신이 보낸 귀찮은 무언가 🤫",
  "일단 사고 본 정체불명의 지출 💸",
  "반품 기한 지나면 세금 확정될 그것 ⚠️",
  "과거의 내가 저지른 귀차니즘의 씨앗 🌱",
  "방구석 한 켠을 차지한 미스터리 상자 🎁",
  "반품할까 입을까 백만 번 고민 중인 옷 👗",
  "충동구매의 흔적이 역력한 정체불명의 물건 🛒",
  "보내는 순간 3만원 아끼는 마법의 박스 🪄",
  "귀차니즘과 지출 방어의 치열한 전장 ⚔️"
];

// DOM Elements Cache
const el = {
  inputShareText: document.getElementById('input-share-text'),
  inputPrice: document.getElementById('input-price'),
  btnAddItem: document.getElementById('btn-add-item'),
  statTax: document.getElementById('stat-tax'),
  statSaved: document.getElementById('stat-saved'),
  lblItemCount: document.getElementById('lbl-item-count'),
  emptyState: document.getElementById('empty-state'),
  itemsList: document.getElementById('items-list'),
  
  // Toast
  clipToast: document.getElementById('clip-toast'),
  clipToastName: document.getElementById('clip-toast-name'),
  clipToastLink: document.getElementById('clip-toast-link'),
  clipToastPrice: document.getElementById('clip-toast-price'),
  btnClipCancel: document.getElementById('btn-clip-cancel'),
  btnClipConfirm: document.getElementById('btn-clip-confirm'),

  // Settings
  btnShowSettings: document.getElementById('btn-show-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  settingsOverlay: document.getElementById('settings-overlay'),
  toggleSimulation: document.getElementById('toggle-simulation'),
  btnExportData: document.getElementById('btn-export-data'),
  btnImportTrigger: document.getElementById('btn-import-trigger'),
  fileImport: document.getElementById('file-import'),
  btnResetData: document.getElementById('btn-reset-data'),

  // Receipt
  btnShowReceipt: document.getElementById('btn-show-receipt'),
  btnCloseReceipt: document.getElementById('btn-close-receipt'),
  receiptOverlay: document.getElementById('receipt-overlay'),
  receiptItemsContainer: document.getElementById('receipt-items-container'),
  receiptTotalTax: document.getElementById('receipt-total-tax'),
  receiptTotalSaved: document.getElementById('receipt-total-saved'),
  receiptNetTax: document.getElementById('receipt-net-tax'),
  receiptDate: document.getElementById('receipt-date'),
  receiptSerial: document.getElementById('receipt-serial'),
  badgeReceiptCount: document.getElementById('badge-receipt-count'),
  btnCopyReceipt: document.getElementById('btn-copy-receipt')
};

// Helper functions
const formatPrice = (price) => Number(price || 0).toLocaleString() + '₩';
const getRandomPlaceholder = () => funnyPlaceholders[Math.floor(Math.random() * funnyPlaceholders.length)];

// Save to Storage (chrome.storage.local with localStorage fallback)
const saveState = () => {
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.set({ 'coupang_laziness_tax_state': state });
  } else {
    localStorage.setItem('coupang_laziness_tax_state', JSON.stringify(state));
  }
};

// Load from Storage
const loadState = () => {
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(['coupang_laziness_tax_state'], (result) => {
      const data = result.coupang_laziness_tax_state;
      if (data) {
        state = { ...state, ...data };
      }
      normalizeState();
      initUI();
    });
  } else {
    const data = localStorage.getItem('coupang_laziness_tax_state');
    if (data) {
      try {
        state = JSON.parse(data);
      } catch (e) {
        console.error("Error loading state", e);
      }
    }
    normalizeState();
    initUI();
  }
};

const normalizeState = () => {
  if (!state.items) state.items = [];
  if (!state.taxHistory) state.taxHistory = [];
  if (state.totalTax === undefined) state.totalTax = 0;
  if (state.totalGuarded === undefined) state.totalGuarded = 0;
  if (state.simulationMode === undefined) state.simulationMode = false;
};

const initUI = () => {
  el.toggleSimulation.checked = state.simulationMode;
  updateStats();
  renderItems();
};

// Reset All State
const resetState = () => {
  if (confirm("정말로 모든 반품 리스트와 게으름 세금 누적 기록을 삭제하시겠습니까? 복구할 수 없습니다.")) {
    state = {
      items: [],
      totalTax: 0,
      totalGuarded: 0,
      simulationMode: false,
      taxHistory: []
    };
    saveState();
    initUI();
    togglePanel(el.settingsOverlay, false);
  }
};

// Update Stats Display
const updateStats = () => {
  el.statTax.textContent = formatPrice(state.totalTax);
  el.statSaved.textContent = formatPrice(state.totalGuarded);
  
  // Badge count for tax receipts
  const taxCount = state.taxHistory.length;
  if (taxCount > 0) {
    el.badgeReceiptCount.textContent = taxCount;
    el.badgeReceiptCount.classList.remove('hidden');
  } else {
    el.badgeReceiptCount.classList.add('hidden');
  }
};

// Clean Input Text & Parse Coupang Links
const parseInput = (text) => {
  if (!text) return null;
  
  // Try to find a URL
  const urlRegex = /(https?:\/\/[^\s]+)/i;
  const urlMatch = text.match(urlRegex);
  const url = urlMatch ? urlMatch[0] : '';
  
  if (!url) return null; // Needs at least a URL to track
  
  let productName = '';
  
  // Try Coupang Kakao style format: "쿠팡! | 상품명 \n URL"
  if (text.includes('쿠팡!')) {
    const parts = text.split('|');
    if (parts.length > 1) {
      const lines = parts[1].split('\n');
      productName = lines[0].trim();
    }
  }
  
  // If still no name, clean the text if URL was embedded in text
  if (!productName) {
    let cleaned = text.replace(url, '').replace(/쿠팡!|쿠팡|추천합니다|공유/g, '').trim();
    cleaned = cleaned.replace(/[|\[\]\n\r]/g, '').trim();
    if (cleaned.length > 3) {
      productName = cleaned;
    }
  }

  if (!productName) {
    productName = getRandomPlaceholder();
  }

  return {
    name: productName,
    url: url
  };
};

// Toggle Overlay Animation
const togglePanel = (panelEl, show) => {
  if (show) {
    panelEl.classList.remove('hidden');
    panelEl.offsetHeight; // force reflow
    panelEl.classList.remove('translate-y-full');
    panelEl.classList.add('translate-y-0');
  } else {
    panelEl.classList.remove('translate-y-0');
    panelEl.classList.add('translate-y-full');
    setTimeout(() => {
      panelEl.classList.add('hidden');
    }, 300);
  }
};

// Add Item to Timeline
const addItem = (name, url, price) => {
  const parsedPrice = parseInt(price) || 30000;
  
  const newItem = {
    id: Date.now() + Math.random().toString(36).substr(2, 9),
    name: name || getRandomPlaceholder(),
    url: url,
    price: parsedPrice,
    createdAt: new Date().toISOString(),
    isSimulation: state.simulationMode,
    simulationTimeRemaining: 30
  };

  state.items.unshift(newItem);
  saveState();
  renderItems();
  
  // Visual feedback
  el.inputShareText.value = '';
  el.inputPrice.value = '30000';
  
  // Confetti effect for adding
  confetti({
    particleCount: 50,
    spread: 60,
    origin: { y: 0.8 }
  });
};

// Remove active item
const deleteItem = (id) => {
  state.items = state.items.filter(item => item.id !== id);
  saveState();
  updateStats();
  renderItems();
};

// Handlers for item decisions
window.handleReturnComplete = (id) => {
  const item = state.items.find(i => i.id === id);
  if (!item) return;

  confetti({
    particleCount: 150,
    spread: 80,
    origin: { y: 0.6 },
    colors: ['#22c55e', '#ffffff', '#3b82f6', '#facc15']
  });

  state.totalGuarded += item.price;
  deleteItem(id);
};

window.handleWearItem = (id) => {
  const item = state.items.find(i => i.id === id);
  if (!item) return;

  state.totalTax += item.price;
  state.taxHistory.unshift({
    name: item.name,
    price: item.price,
    date: new Date().toISOString().replace('T', ' ').substring(0, 19),
    action: 'KEPT'
  });
  deleteItem(id);
};

// Calculate D-Day and return metadata
const calculateTimeMetrics = (item) => {
  const createdTime = new Date(item.createdAt).getTime();
  const now = Date.now();
  
  if (item.isSimulation) {
    const secondsElapsed = Math.floor((now - createdTime) / 1000);
    const remaining = Math.max(0, 30 - secondsElapsed);
    
    let colorClass = 'bg-green-500/10 text-green-500 border-green-500/20';
    let badgeText = `D-30s`;
    let alertState = 'green';
    
    if (remaining <= 6) {
      colorClass = 'bg-red-500/10 text-red-500 border-red-500/20 border-red-500 animate-pulse-fast';
      badgeText = `D-${remaining}s`;
      alertState = 'red';
    } else if (remaining <= 15) {
      colorClass = 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      badgeText = `D-${remaining}s`;
      alertState = 'amber';
    } else {
      badgeText = `D-${remaining}s`;
    }

    return {
      remainingSeconds: remaining,
      expired: remaining <= 0,
      colorClass,
      badgeText,
      alertState,
      timeLeftStr: `${remaining}초 남음`
    };
  } else {
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    const targetTime = createdTime + thirtyDaysMs;
    const difference = targetTime - now;
    
    const remainingDays = Math.max(0, Math.floor(difference / (1000 * 60 * 60 * 24)));
    const remainingHours = Math.max(0, Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
    const remainingMin = Math.max(0, Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)));
    
    let colorClass = 'bg-green-500/10 text-green-500 border-green-500/20';
    let badgeText = `D-${remainingDays}`;
    let alertState = 'green';
    
    if (remainingDays <= 6) {
      colorClass = 'bg-red-500/10 text-red-500 border-red-500/20 border-red-500 animate-pulse-fast';
      alertState = 'red';
    } else if (remainingDays <= 15) {
      colorClass = 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      alertState = 'amber';
    }

    return {
      remainingSeconds: Math.floor(difference / 1000),
      expired: difference <= 0,
      colorClass,
      badgeText,
      alertState,
      timeLeftStr: remainingDays > 0 ? `${remainingDays}일 ${remainingHours}시간 남음` : `${remainingHours}시간 ${remainingMin}분 남음`
    };
  }
};

// Determine the action button label dynamically based on product name
const getConfirmActionText = (name) => {
  const lowerName = name.toLowerCase();
  
  // Clothing / Wearable keywords
  const wearKeywords = ['옷', '셔츠', '바지', '원피스', '의류', '재킷', '슈즈', '신발', '가디건', '니트', '치마', '티셔츠', '웨어', '패딩', '코트', '블라우스', '양말', '모자', '장갑', '의수', '벨트', '이너', '속옷', '팬티', '브라'];
  // Food / Eat keywords
  const eatKeywords = ['라면', '음료', '푸드', '햇반', '김치', '과자', '초콜릿', '식품', '젤리', '커피', '만두', '고기', '쌀', '생수', '탄산', '주스', '우유', '컵누들', '면', '간식', '스낵', '두유', '치즈', '소시지'];
  
  if (wearKeywords.some(keyword => lowerName.includes(keyword))) {
    return '그냥 입음';
  } else if (eatKeywords.some(keyword => lowerName.includes(keyword))) {
    return '그냥 먹음';
  } else {
    return '그냥 사용';
  }
};

// Render active items list
const renderItems = () => {
  const itemsCount = state.items.length;
  el.lblItemCount.textContent = `TOTAL: ${itemsCount}건`;
  
  if (itemsCount === 0) {
    el.emptyState.classList.remove('hidden');
    el.itemsList.innerHTML = '';
    return;
  }
  
  el.emptyState.classList.add('hidden');
  
  let html = '';
  state.items.forEach(item => {
    const metrics = calculateTimeMetrics(item);
    
    let cardBorderGlow = 'border-slate-800';
    let shakeClass = '';
    if (metrics.alertState === 'red') {
      cardBorderGlow = 'border-red-500/40 glow-red';
      shakeClass = 'wobble-element';
    } else if (metrics.alertState === 'amber') {
      cardBorderGlow = 'border-amber-500/40 glow-amber';
    }

    const actionText = getConfirmActionText(item.name);

    html += `
      <div class="bg-[#141a26] border ${cardBorderGlow} ${shakeClass} rounded-xl p-3 flex flex-col gap-2.5 relative transition-all duration-300">
        <div class="flex items-start justify-between gap-2.5">
          <div class="min-w-0 flex-1">
            <a href="${item.url}" target="_blank" class="font-bold text-[11px] text-slate-100 line-clamp-2 hover:underline hover:text-blue-400 transition-all flex items-center gap-1">
              ${item.name}
              <i data-lucide="external-link" class="w-3 h-3 flex-shrink-0 opacity-60"></i>
            </a>
            <span class="text-[10px] text-slate-400 font-semibold font-mono mt-0.5 block">금액: ${formatPrice(item.price)}</span>
          </div>
          <div class="flex-shrink-0 flex flex-col items-end gap-0.5">
            <span class="px-1.5 py-0.5 text-[9px] font-black rounded border font-mono tracking-tighter ${metrics.colorClass}">
              ${metrics.badgeText}
            </span>
            <span class="text-[8px] text-slate-500 font-mono">${metrics.timeLeftStr}</span>
          </div>
        </div>

        <div class="flex gap-1.5 border-t border-slate-900 pt-2">
          <button data-action="return-complete" data-id="${item.id}" class="flex-1 py-1.5 rounded-lg bg-green-950/20 border border-green-900/30 text-green-400 font-bold text-[10px] flex items-center justify-center gap-1 hover:bg-green-900/20 hover:text-green-300 transition-all active:scale-95">
            <i data-lucide="shield-check" class="w-3 h-3"></i> 반품 완료 (방어)
          </button>
          <button data-action="wear-item" data-id="${item.id}" class="flex-1 py-1.5 rounded-lg bg-red-950/20 border border-red-900/30 text-red-400 font-bold text-[10px] flex items-center justify-center gap-1 hover:bg-red-900/20 hover:text-red-300 transition-all active:scale-95">
            <i data-lucide="x-circle" class="w-3 h-3"></i> ${actionText} (확정)
          </button>
        </div>
      </div>
    `;
  });
  
  el.itemsList.innerHTML = html;
  lucide.createIcons();
};

// Polling function for active timers & auto expiration
const startGlobalTimer = () => {
  setInterval(() => {
    let changed = false;
    
    state.items.forEach(item => {
      const metrics = calculateTimeMetrics(item);
      if (metrics.expired) {
        state.totalTax += item.price;
        state.taxHistory.unshift({
          name: item.name,
          price: item.price,
          date: new Date().toISOString().replace('T', ' ').substring(0, 19),
          action: 'EXPIRED'
        });
        state.items = state.items.filter(i => i.id !== item.id);
        changed = true;
      }
    });

    if (changed || state.items.length > 0) {
      saveState();
      updateStats();
      renderItems();
    }
  }, 1000);
};

// Clipboard auto-detection logic
let lastClipboardText = '';
const checkClipboard = async () => {
  try {
    if (!navigator.clipboard || !navigator.clipboard.readText) return;
    
    const text = await navigator.clipboard.readText();
    if (!text || text === lastClipboardText) return;
    
    const parsed = parseInput(text);
    if (parsed && parsed.url) {
      lastClipboardText = text;
      showClipboardToast(parsed.name, parsed.url);
    }
  } catch (err) {
    // Silent fail if no permission yet
  }
};

const showClipboardToast = (name, url) => {
  el.clipToastName.textContent = name;
  el.clipToastLink.textContent = url;
  
  const currentPrice = parseInt(el.inputPrice.value) || 30000;
  el.clipToastPrice.textContent = formatPrice(currentPrice);
  
  el.clipToast.classList.remove('hidden');
  el.clipToast.classList.remove('translate-y-full', 'opacity-0');
  el.clipToast.classList.add('animate-slide-up');
};

const hideClipboardToast = () => {
  el.clipToast.classList.remove('animate-slide-up');
  el.clipToast.classList.add('translate-y-full', 'opacity-0');
  setTimeout(() => {
    el.clipToast.classList.add('hidden');
  }, 300);
};

// Build thermal text receipt for clipboard copying
const copyTextReceipt = () => {
  const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const serialNum = el.receiptSerial.textContent;
  
  let itemsStr = '';
  if (state.taxHistory.length === 0) {
    itemsStr = '     세금이 매겨진 게으름 항목이 없습니다.\n';
  } else {
    state.taxHistory.forEach(item => {
      const displayName = item.name.length > 18 ? item.name.substring(0, 16) + '..' : item.name.padEnd(18);
      const displayPrice = ('₩' + item.price.toLocaleString()).padStart(10);
      itemsStr += `${displayName} ${displayPrice}\n`;
    });
  }
  
  const netTax = state.totalTax - state.totalGuarded;
  const netTaxStr = netTax < 0 ? `-₩${Math.abs(netTax).toLocaleString()}` : `₩${netTax.toLocaleString()}`;
  const asciiReceipt = 
`================================
      LAZINESS TAX RECEIPT      
      - 귀차니즘 세금 명세서 -     
================================
발행처: 쿠팡 반품 교정 본부
일시: ${dateStr}
번호: #${serialNum}
--------------------------------
세금 부과 항목          금액
--------------------------------
${itemsStr}--------------------------------
귀차니즘 지출 세금: ₩${state.totalTax.toLocaleString()}
지켜낸 지출 방어액: ₩${state.totalGuarded.toLocaleString()}
--------------------------------
실제 날린 금액(NET): ${netTaxStr}
================================
  |||| | ||||| | || ||||| | | ||
      THANKS FOR BEING LAZY      
 "귀차니즘은 비싼 세금을 동반합니다. 
 다음 반품은 귀찮아도 꼭 완료하세요!"
================================`;

  navigator.clipboard.writeText(asciiReceipt)
    .then(() => {
      const originalText = el.btnCopyReceipt.innerHTML;
      el.btnCopyReceipt.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5"></i> 클립보드 복사 완료!`;
      lucide.createIcons();
      
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.8 }
      });
      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.8 }
      });

      setTimeout(() => {
        el.btnCopyReceipt.innerHTML = originalText;
        lucide.createIcons();
      }, 2000);
    });
};

// Render receipt thermal panel
const populateReceipt = () => {
  el.receiptDate.textContent = `일시: ` + new Date().toISOString().replace('T', ' ').substring(0, 19);
  
  let html = '';
  if (state.taxHistory.length === 0) {
    html = `<div class="text-[#8e8e89] text-center py-6 italic">세금이 매겨진 게으름 항목이 없습니다.</div>`;
  } else {
    state.taxHistory.forEach(item => {
      html += `
        <div class="flex justify-between text-[#1e1e1c] py-0.5 border-b border-[#ecece8]">
          <span class="truncate pr-4 text-left">${item.name}</span>
          <span class="font-bold flex-shrink-0">₩${item.price.toLocaleString()}</span>
        </div>
      `;
    });
  }
  
  el.receiptItemsContainer.innerHTML = html;
  el.receiptTotalTax.textContent = state.totalTax.toLocaleString();
  el.receiptTotalSaved.textContent = state.totalGuarded.toLocaleString();
  const netTax = state.totalTax - state.totalGuarded;
  el.receiptNetTax.textContent = netTax < 0 ? `-₩ ${Math.abs(netTax).toLocaleString()}` : `₩ ${netTax.toLocaleString()}`;
};

// Backup & Restore helpers
const exportData = () => {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `coupang_laziness_tax_backup_${new Date().toISOString().substring(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};

const importData = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (parsed && (parsed.items || parsed.totalTax !== undefined)) {
        state = {
          items: parsed.items || [],
          totalTax: parsed.totalTax || 0,
          totalGuarded: parsed.totalGuarded || 0,
          simulationMode: parsed.simulationMode || false,
          taxHistory: parsed.taxHistory || []
        };
        saveState();
        initUI();
        alert("백업 데이터를 정상적으로 복원했습니다!");
        togglePanel(el.settingsOverlay, false);
      } else {
        alert("올바른 백업 파일 형식이 아닙니다.");
      }
    } catch (err) {
      alert("파일 읽기 도중 오류가 발생했습니다.");
    }
  };
  reader.readAsText(file);
};

// EVENT LISTENERS REGISTER
const registerEvents = () => {
  
  // Manual Add Button
  el.btnAddItem.addEventListener('click', () => {
    const text = el.inputShareText.value.trim();
    const price = parseInt(el.inputPrice.value) || 30000;
    
    if (!text) {
      alert("쿠팡 상품 링크 또는 텍스트를 입력해주세요!");
      return;
    }

    const parsed = parseInput(text);
    if (parsed) {
      addItem(parsed.name, parsed.url, price);
    } else {
      addItem(text, 'https://link.coupang.com', price);
    }
  });

  // Quick price chips click
  document.querySelectorAll('.btn-chip').forEach(button => {
    button.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-chip').forEach(b => {
        b.classList.remove('border-blue-500/30', 'text-blue-400');
      });
      
      const val = e.target.getAttribute('data-val');
      el.inputPrice.value = val;
      e.target.classList.add('border-blue-500/30', 'text-blue-400');
    });
  });

  // Clipboard toast actions
  el.btnClipCancel.addEventListener('click', hideClipboardToast);
  el.btnClipConfirm.addEventListener('click', () => {
    const name = el.clipToastName.textContent;
    const url = el.clipToastLink.textContent;
    const currentPrice = parseInt(el.inputPrice.value) || 30000;
    
    addItem(name, url, currentPrice);
    hideClipboardToast();
  });

  // Panel toggles (Settings)
  el.btnShowSettings.addEventListener('click', () => togglePanel(el.settingsOverlay, true));
  el.btnCloseSettings.addEventListener('click', () => togglePanel(el.settingsOverlay, false));
  
  // Panel toggles (Receipt)
  el.btnShowReceipt.addEventListener('click', () => {
    populateReceipt();
    el.receiptSerial.textContent = `${Math.floor(1000+Math.random()*9000)}-${Math.floor(1000+Math.random()*9000)}-${Math.floor(1000+Math.random()*9000)}`;
    togglePanel(el.receiptOverlay, true);
  });
  el.btnCloseReceipt.addEventListener('click', () => togglePanel(el.receiptOverlay, false));

  // Copy Receipt Text
  el.btnCopyReceipt.addEventListener('click', copyTextReceipt);

  // Simulation mode toggle
  el.toggleSimulation.addEventListener('change', (e) => {
    state.simulationMode = e.target.checked;
    
    state.items.forEach(item => {
      item.isSimulation = state.simulationMode;
      item.createdAt = new Date().toISOString();
    });
    
    saveState();
    renderItems();
  });

  // Backup & Restore buttons
  el.btnResetData.addEventListener('click', resetState);
  el.btnExportData.addEventListener('click', exportData);
  el.btnImportTrigger.addEventListener('click', () => el.fileImport.click());
  el.fileImport.addEventListener('change', importData);

  // Event delegation for return complete / wear item clicks (CSP compliant)
  el.itemsList.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    
    const action = button.getAttribute('data-action');
    const itemId = button.getAttribute('data-id');
    if (!action || !itemId) return;
    
    if (action === 'return-complete') {
      window.handleReturnComplete(itemId);
    } else if (action === 'wear-item') {
      window.handleWearItem(itemId);
    }
  });

  // Storage synchronization listener
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.coupang_laziness_tax_state) {
        state = changes.coupang_laziness_tax_state.newValue || {};
        normalizeState();
        initUI();
      }
    });
  }

  // Window focus event to auto scan clipboard
  window.addEventListener('focus', () => {
    setTimeout(checkClipboard, 500);
  });

  // Detect on start
  setTimeout(checkClipboard, 800);
};

// ON INITIALIZATION
window.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  loadState();
  registerEvents();
  startGlobalTimer();
});
