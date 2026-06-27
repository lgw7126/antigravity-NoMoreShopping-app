const getProductDetails = () => {
  // Desktop Coupang Selectors
  let nameEl = document.querySelector('h2.prod-buy-header__title');
  let priceEl = document.querySelector('span.total-price strong') || document.querySelector('span.total-price') || document.querySelector('strong.price-value');
  
  // Mobile Coupang Selectors fallback
  if (!nameEl) {
    nameEl = document.querySelector('.prod-buy-header__title') || document.querySelector('.product-title');
  }
  if (!priceEl) {
    priceEl = document.querySelector('.price-value') || document.querySelector('.prod-price .price');
  }
  
  const name = nameEl ? nameEl.textContent.trim() : '쿠팡 상품';
  let price = 30000; // Default fallback
  
  if (priceEl) {
    const priceText = priceEl.textContent.replace(/[^0-9]/g, '');
    if (priceText) {
      price = parseInt(priceText, 10);
    }
  }
  
  return {
    name: name,
    price: price,
    url: window.location.href
  };
};

const injectWidget = () => {
  // Check if we are on a product detail page
  const isProductPage = window.location.href.includes('/vp/products/') || window.location.href.includes('/nm/products/');
  if (!isProductPage) return;

  // Create style element to inject CSS
  const style = document.createElement('style');
  style.textContent = `
    .c-tracker-widget {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      font-family: 'Malgun Gothic', -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .c-tracker-btn {
      background: #0f141c !important;
      color: #f1f5f9 !important;
      border: 1px solid rgba(239, 68, 68, 0.3) !important;
      border-radius: 9999px !important;
      padding: 12px 22px !important;
      font-size: 12px !important;
      font-weight: bold !important;
      cursor: pointer !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), 0 0 10px rgba(239, 68, 68, 0.15) !important;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
      outline: none !important;
      line-height: 1 !important;
    }
    .c-tracker-btn:hover {
      background: #161c28 !important;
      transform: translateY(-2px) !important;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5), 0 0 15px rgba(239, 68, 68, 0.25) !important;
      border-color: rgba(239, 68, 68, 0.5) !important;
    }
    .c-tracker-btn:active {
      transform: scale(0.95) !important;
    }
    .c-tracker-icon {
      color: #ef4444 !important;
      display: flex !important;
      align-items: center !important;
    }
    .c-tracker-toast {
      position: fixed;
      bottom: 84px;
      right: 24px;
      background: #111827;
      color: #fff;
      border: 1px solid rgba(34, 197, 94, 0.3);
      padding: 12px 20px;
      border-radius: 12px;
      font-size: 11px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5);
      z-index: 999999;
      display: flex;
      flex-direction: column;
      gap: 4px;
      opacity: 0;
      transform: translateY(10px);
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: none;
      max-width: 280px;
    }
    .c-tracker-toast.show {
      opacity: 1;
      transform: translateY(0);
    }
    .c-tracker-toast-title {
      font-weight: bold;
      color: #22c55e;
      font-size: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .c-tracker-toast-desc {
      color: #9ca3af;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  `;
  document.head.appendChild(style);

  // Create Container
  const container = document.createElement('div');
  container.className = 'c-tracker-widget';

  // Create Button
  const button = document.createElement('button');
  button.className = 'c-tracker-btn';
  button.innerHTML = `
    <span class="c-tracker-icon">
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"/>
        <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/>
        <path d="M12 6v12"/>
      </svg>
    </span>
    구매 완료 - Tracker 추가
  `;

  // Create Toast container
  const toast = document.createElement('div');
  toast.className = 'c-tracker-toast';
  toast.innerHTML = `
    <div class="c-tracker-toast-title">
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: #22c55e">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
      반품 추적 시작!
    </div>
    <div class="c-tracker-toast-desc"></div>
  `;

  container.appendChild(button);
  document.body.appendChild(container);
  document.body.appendChild(toast);

  // Click Action
  button.addEventListener('click', () => {
    const details = getProductDetails();
    
    // Save to chrome extension local storage
    chrome.storage.local.get(['coupang_laziness_tax_state'], (result) => {
      let state = result.coupang_laziness_tax_state || {
        items: [],
        totalTax: 0,
        totalGuarded: 0,
        simulationMode: false,
        taxHistory: []
      };

      const newItem = {
        id: Date.now() + Math.random().toString(36).substr(2, 9),
        name: details.name,
        url: details.url,
        price: details.price,
        createdAt: new Date().toISOString(),
        isSimulation: state.simulationMode || false,
        simulationTimeRemaining: 30
      };

      state.items.unshift(newItem);

      chrome.storage.local.set({ 'coupang_laziness_tax_state': state }, () => {
        // Show Toast Feedback
        toast.querySelector('.c-tracker-toast-desc').textContent = `${details.name} (${details.price.toLocaleString()}원)`;
        toast.classList.add('show');
        
        setTimeout(() => {
          toast.classList.remove('show');
        }, 2500);
      });
    });
  });
};

// Check if document is already loaded
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  setTimeout(injectWidget, 1000);
} else {
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(injectWidget, 1000);
  });
}
