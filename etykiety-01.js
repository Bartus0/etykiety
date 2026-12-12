
    // =========================================================================
    // STAN APLIKACJI (PUSTY NA STARCIE)
    // =========================================================================
    let activeTab = "labels";
    let items = [];
    let orientation = "portrait";

    let apkType = "percent";
    let storeType = "percent";
    let stripHeightClass = "h-47";

    let apkPromos = [];
    let storePromos = [];
    let tempBrands = [];
    let toastTimer = null;

    function escapeHTML(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function showToast(message) {
      const bar = document.getElementById("toastBar");
      bar.textContent = message;
      bar.classList.add("visible");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        bar.classList.remove("visible");
      }, 3000);
    }

    function switchTab(tab) {
      activeTab = tab;
      document.getElementById("tabBtnLabels").classList.toggle("active", tab === "labels");
      document.getElementById("tabBtnPromos").classList.toggle("active", tab === "promos");
      document.getElementById("tabLabels").classList.toggle("active", tab === "labels");
      document.getElementById("tabPromos").classList.toggle("active", tab === "promos");

      const styleTag = document.getElementById("dynamic-page-orientation");
      if (tab === "labels") {
        styleTag.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;
        requestAnimationFrame(fitAllPrices);
      } else {
        styleTag.textContent = `@media print { @page { size: A4 portrait; margin: 0; } }`;
        requestAnimationFrame(() => fitPromoGraphics());
      }
    }

    function clearCurrentTab() {
      if (activeTab === "labels") {
        items = [];
        renderQueue();
        renderSheet();
        showToast("Wyczyszczono zakładkę etykiet.");
      } else {
        apkPromos = [];
        storePromos = [];
        tempBrands = [];
        renderTempBrands();
        renderPromoQueues();
        renderPromoSheet();
        updateLiveApkPreview();
        updateLiveStorePreview();
        showToast("Wyczyszczono zakładkę promocji.");
      }
    }

    function printActiveTab() {
      if (document.getElementById('autoExpiryDialog')?.open || document.getElementById('labelEditDialog')?.open) return;
      if (activeTab === "labels") {
        if (items.length === 0) {
          showToast("Dodaj przynajmniej jedną etykietę przed wydrukiem.");
          return;
        }
        fitAllPrices();
        window.print();
      } else {
        if (apkPromos.length === 0 && storePromos.length === 0) {
          showToast("Dodaj promocję APK lub pasek sklepowy przed wydrukiem.");
          return;
        }
        fitPromoGraphics();
        window.print();
      }
    }

    // =========================================================================
    // ZAKŁADKA 1: ETYKIETY 60x45 mm
    // =========================================================================
    function formatPLN(value) {
      return Number(value).toLocaleString("pl-PL", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }

    function calculateUnitInfo(price, weight, unit) {
      const p = parseFloat(price);
      const w = parseFloat(weight);
      if (isNaN(p) || p <= 0 || isNaN(w) || w <= 0) {
        return { weightLabel: "", unitPriceLabel: "" };
      }

      let baseAmount = w;
      let targetUnit = "1 kg";

      if (unit === "g") {
        baseAmount = w / 1000;
        targetUnit = "1 kg";
      } else if (unit === "kg") {
        baseAmount = w;
        targetUnit = "1 kg";
      } else if (unit === "ml") {
        baseAmount = w / 1000;
        targetUnit = "1 l";
      } else if (unit === "l") {
        baseAmount = w;
        targetUnit = "1 l";
      }

      const unitPrice = p / baseAmount;
      const formattedWeight = Number(w).toLocaleString("pl-PL", { maximumFractionDigits: 3 }) + " " + unit;
      const formattedUnitPrice = "Cena za " + targetUnit + ": " + formatPLN(unitPrice) + " zł";

      return { weightLabel: formattedWeight, unitPriceLabel: formattedUnitPrice };
    }

    // Rozmiary podane jako wysokość × szerokość; obie etykiety są poziome.
    const LABEL_SIZES = {
      small: { width: 60, height: 45, caption: "45 × 60 mm" },
      large: { width: 90, height: 60, caption: "60 × 90 mm" }
    };

    function buildLabelHTML(name, price, weight, unit, isStandalone = false, size = "small") {
      const safeName = (name || "NAZWA PRODUKTU").trim();
      const numPrice = parseFloat(price);
      const formattedPrice = !isNaN(numPrice) && numPrice > 0 ? formatPLN(numPrice) : "0,00";
      const unitInfo = calculateUnitInfo(numPrice, weight, unit);

      const bottomHTML = unitInfo.unitPriceLabel
        ? `<div class="label-bottom">
             <span class="label-weight">${escapeHTML(unitInfo.weightLabel)}</span>
             <span class="label-unit-price">${escapeHTML(unitInfo.unitPriceLabel)}</span>
           </div>`
        : `<div class="label-bottom">
             <span class="label-weight">Cena brutto</span>
             <span class="label-unit-price">1 szt.</span>
           </div>`;

      return `
        <div class="label-box ${size === "large" ? "label-large" : "label-small"} ${isStandalone ? "standalone-preview" : ""}">
          <div class="label-top">
            <div class="label-name">${escapeHTML(safeName)}</div>
          </div>
          <div class="label-middle">
            <div class="price-fit-wrapper">
              <span class="price-text">${formattedPrice}<span class="price-currency">zł</span></span>
            </div>
          </div>
          ${bottomHTML}
        </div>
      `;
    }

    function fitAllPrices() {
      const wrappers = document.querySelectorAll(".price-fit-wrapper");
      wrappers.forEach((wrapper) => {
        const textEl = wrapper.querySelector(".price-text");
        if (!textEl) return;

        const availW = wrapper.clientWidth;
        const availH = wrapper.clientHeight;
        if (availW <= 0 || availH <= 0) return;

        const targetW = availW * 0.94;
        const targetH = availH * 0.92;

        let low = 10;
        let high = 220;
        let best = low;

        while (low <= high) {
          const mid = Math.floor((low + high) / 2);
          textEl.style.fontSize = mid + "px";

          if (textEl.scrollWidth <= targetW && textEl.offsetHeight <= targetH) {
            best = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
        textEl.style.fontSize = best + "px";
      });
    }

    function updateLiveLabelPreview() {
      const name = document.getElementById("prodName").value;
      const price = document.getElementById("prodPrice").value;
      const weight = document.getElementById("prodWeight").value;
      const unit = document.getElementById("prodUnit").value;

      const unitInfo = calculateUnitInfo(price, weight, unit);
      document.getElementById("liveUnitCalc").textContent = unitInfo.unitPriceLabel || "—";

      const container = document.getElementById("liveLabelPreviewContainer");
      const size = document.getElementById("prodSize").value;
      document.getElementById("liveLabelSizeCaption").textContent = `Podgląd 1:1 (${LABEL_SIZES[size].caption})`;
      container.innerHTML = buildLabelHTML(name, price, weight, unit, true, size);
      fitAllPrices();
    }

    function addLabelFromForm(e) {
      e.preventDefault();
      const nameEl = document.getElementById("prodName");
      const priceEl = document.getElementById("prodPrice");
      const qtyEl = document.getElementById("prodQty");
      const weightEl = document.getElementById("prodWeight");
      const unitEl = document.getElementById("prodUnit");

      const name = nameEl.value.trim();
      const price = parseFloat(priceEl.value);
      const qty = parseInt(qtyEl.value, 10) || 1;
      const weight = weightEl.value ? parseFloat(weightEl.value) : null;
      const unit = unitEl.value;

      if (!name || isNaN(price) || price <= 0) return;

      const size = document.getElementById("prodSize").value;
      items.push({ id: Date.now() + Math.random(), name, price, qty, weight, unit, size });

      nameEl.value = "";
      priceEl.value = "";
      weightEl.value = "";
      qtyEl.value = "";
      nameEl.focus();

      updateLiveLabelPreview();
      renderQueue();
      renderSheet();
    }

    function changeItemQty(id, delta) {
      const idx = items.findIndex((x) => x.id === id);
      if (idx === -1) return;
      if (items[idx].qty + delta > 500) { showToast("Maksymalnie 500 kopii jednej pozycji."); return; }
      items[idx].qty += delta;
      if (items[idx].qty <= 0) items.splice(idx, 1);
      renderQueue();
      renderSheet();
    }

    function removeItem(id) {
      items = items.filter((x) => x.id !== id);
      renderQueue();
      renderSheet();
    }

    function renderQueue() {
      const listEl = document.getElementById("queueList");
      document.getElementById("queueCountBadge").textContent = items.length + " poz.";

      if (items.length === 0) {
        listEl.innerHTML = `<div style="text-align:center; color:#4b5563; font-size:12px; padding:10px 0;">Brak dodanych etykiet.</div>`;
        return;
      }

      listEl.innerHTML = items
        .map((item) => {
          const uInfo = calculateUnitInfo(item.price, item.weight, item.unit);
          return `
            <div class="queue-item">
              <div class="queue-item-info">
                <div class="queue-item-name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</div>${item.ean||item.main ? `<span class="auto-queue-code">${item.ean?'EAN: '+escapeHTML(item.ean):''}${item.main&&item.main!==item.ean?' · Kod główny: '+escapeHTML(item.main):''}</span>` : ''}
                <div class="queue-item-meta">
                  <strong>${formatPLN(item.price)} zł</strong> | ${LABEL_SIZES[item.size || "small"].caption}${uInfo.unitPriceLabel ? " | " + escapeHTML(uInfo.unitPriceLabel) : ""}
                </div>
              </div>
              <div class="queue-item-controls">
                <button type="button" class="qty-btn" onclick="changeItemQty(${item.id}, -1)">-</button>
                <span class="qty-val">${item.qty}</span>
                <button type="button" class="qty-btn" onclick="changeItemQty(${item.id}, 1)">+</button>
                <button type="button" class="queue-edit-btn" title="Edytuj etykietę" onclick="openLabelEdit(${item.id})">Edytuj</button><button type="button" class="del-btn" title="Usuń" onclick="removeItem(${item.id})">&times;</button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    function changeOrientation() {
      orientation = document.getElementById("orientationSelect").value;
      const styleTag = document.getElementById("dynamic-page-orientation");
      styleTag.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;
      renderSheet();
    }

    // Najpierw wszystkie małe etykiety, potem duże. Rzędy nie są dzielone
    // pomiędzy strony. Duże wykorzystują wolne miejsce pod małymi.
    function paginateLabels(list, pageOrientation) {
      const availableWidth = pageOrientation === "landscape" ? 270 : 180;
      const availableHeight = pageOrientation === "landscape" ? 180 : 270;
      const pages = [];
      let page = null;
      let usedHeight = 0;
      for (const size of ["small", "large"]) {
        const { width, height } = LABEL_SIZES[size];
        const cols = Math.floor(availableWidth / width);
        const group = list.filter(item => (item.size || "small") === size);
        const flat = group.flatMap(item => Array.from({ length: item.qty }, () => item));
        for (let i = 0; i < flat.length; i += cols) {
          if (!page || usedHeight + height > availableHeight) {
            page = [];
            pages.push(page);
            usedHeight = 0;
          }
          page.push({ size, labels: flat.slice(i, i + cols) });
          usedHeight += height;
        }
      }
      return pages;
    }

    function renderSheet() {
      const container = document.getElementById("sheetContainer");
      const showCutLines = document.getElementById("toggleCutLines").checked;
      const pages = paginateLabels(items, orientation);
      const total = items.reduce((sum, item) => sum + item.qty, 0);
      document.getElementById("statTotalLabels").textContent = `Etykiet: ${total}`;
      document.getElementById("statTotalPages").textContent = `Stron A4: ${pages.length}`;

      if (!total) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>Arkusz etykiet jest pusty</h3>
            <p>Dodaj produkty po lewej stronie. Etykiety 45 × 60 mm i 60 × 90 mm ułożą się automatycznie na arkuszach A4, od mniejszych do większych.</p>
          </div>`;
        return;
      }

      container.innerHTML = pages.map(page => `
        <div class="a4-page label-page ${orientation === "landscape" ? "landscape" : ""} ${showCutLines ? "cut-lines" : ""}">
          ${page.map(row => `<div class="label-row">${row.labels.map(lbl => buildLabelHTML(lbl.name, lbl.price, lbl.weight, lbl.unit, false, row.size)).join("")}</div>`).join("")}
        </div>`).join("");
      requestAnimationFrame(fitAllPrices);
    }

    // =========================================================================
    // ZAKŁADKA 2A: GRUPOWANE PROMOCJE APK
    // =========================================================================
    function setApkType(type) {
      apkType = type;
      document.querySelectorAll("#apkTypeSegments .segment-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.type === type);
      });
      document.getElementById("apkFieldsPercent").style.display = type === "percent" ? "block" : "none";
      document.getElementById("apkFieldsBogo").style.display = type === "bogo" ? "grid" : "none";
      document.getElementById("apkFieldsOnezl").style.display = type === "onezl" ? "grid" : "none";
      document.getElementById("apkFieldsCustom").style.display = type === "custom" ? "grid" : "none";
      updateLiveApkPreview();
    }

    function getApkOffer(data) {
      if (data.type === "percent") return { main: `-${String(data.digits || "20").replace(/[-%\s]/g, "")}%`, sub: "" };
      if (data.type === "bogo") return { main: data.layout || "1+1", sub: data.label || "GRATIS" };
      if (data.type === "onezl") return { main: data.amount || "1 ZŁ", sub: data.prefix || "DRUGI ZA" };
      return { main: data.customMain || "-50 ZŁ", sub: data.customSub || "" };
    }

    function apkOfferKey(data) {
      const normalize = value => String(value || "").trim().replace(/\s+/g, " ").toLocaleUpperCase("pl-PL");
      const offer = getApkOffer(data);
      let main = normalize(offer.main);
      if (data.type === "percent" && /^-\d+(?:[.,]\d+)?%$/.test(main)) main = `-${Number(main.slice(1,-1).replace(",", "."))}%`;
      if (data.type === "bogo") main = main.replace(/\s+/g, "");
      return JSON.stringify([data.type, main, normalize(offer.sub)]);
    }

    function apkGroupHeight(count) { return Math.max(24, count * 8.5 + 4); }

    function formatUntil(value, prefixDo = true) {
      if (!value) return "";
      const normalized = String(value).trim();
      if (!prefixDo) return escapeHTML(normalized.replace(/^do\s*/i, ""));
      return escapeHTML(/^do\b/i.test(normalized) ? normalized : `do ${normalized}`);
    }

    function buildApkPromoGraphicHTML(data) {
      if (data.type === "percent") {
        const digits = String(data.digits || "20").replace(/[-%\s]/g, "") || "20";
        return `<div class="apk-hero-percent"><span class="apk-minus"></span><span class="apk-digits-wrap"><span class="apk-digits">${escapeHTML(digits)}</span><span class="apk-pct-sign">%</span></span></div>`;
      }
      if (data.type === "bogo") {
        return `<div class="apk-bogo-digits">${escapeHTML(data.layout || "1+1")}</div><div class="apk-bogo-stamp">${escapeHTML(data.label || "GRATIS")}</div>`;
      }
      if (data.type === "onezl") {
        const rawAmount = String(data.amount || "1 ZŁ").trim();
        const amtMatch = rawAmount.match(/([0-9]+(?:[.,][0-9]+)?)\s*(.*)/);
        const numPart = amtMatch ? amtMatch[1] : "1";
        const unitPart = amtMatch && amtMatch[2] ? amtMatch[2].toUpperCase() : "ZŁ";
        return `<div class="apk-onezl-pre">${escapeHTML(data.prefix || "DRUGI ZA")}</div><div class="apk-onezl-main"><span class="apk-onezl-num">${escapeHTML(numPart)}</span><span class="apk-onezl-unit">${escapeHTML(unitPart)}</span></div>`;
      }
      return `<div class="apk-custom-main">${escapeHTML(data.customMain || "PROMOCJA")}</div>${data.customSub ? `<div class="apk-custom-sub">${escapeHTML(data.customSub)}</div>` : ""}`;
    }

    function buildApkSingleHTML(data, isStandalone = false) {
      return `<div class="apk-card ${isStandalone ? "standalone-preview" : ""}">
        <div class="apk-header">
          <span class="apk-header-tag">APK</span>
          <span class="apk-header-date">${formatUntil(data.until, false)}</span>
        </div>
        <div class="apk-center"><div class="apk-graphic">${buildApkPromoGraphicHTML(data)}</div></div>
        <div class="apk-footer">
          <div class="apk-brand">${escapeHTML(data.brand || "ADIDAS")}</div>
          ${data.note ? `<div class="apk-note">${escapeHTML(data.note)}</div>` : ""}
        </div>
      </div>`;
    }

    function buildApkGroupTypeGraphicHTML(data) {
      return `<div class="apk-group-hero">
        <div class="apk-group-tag">APK</div>
        <div class="apk-graphic">${buildApkPromoGraphicHTML(data)}</div>
      </div>`;
    }

    function buildApkGroupHTML(entries, isStandalone = false, heightOverride = null) {
      const data = entries[0];
      const height = heightOverride ?? apkGroupHeight(entries.length);
      return `<div class="apk-group ${isStandalone ? "standalone-preview" : ""}" style="height:${height}mm">
        <div class="apk-group-type">
          ${buildApkGroupTypeGraphicHTML(data)}
        </div>
        <div class="apk-group-items">${entries.map(entry => `<div class="apk-group-entry">
          <div class="apk-entry-text"><div class="apk-entry-brand">${escapeHTML(entry.brand || "ADIDAS")}</div>${entry.note ? `<div class="apk-entry-note">${escapeHTML(entry.note)}</div>` : ""}</div>
          <div class="apk-entry-date">${formatUntil(entry.until, true)}</div>
        </div>`).join("")}</div>
      </div>`;
    }

    function fitPromoGraphics(root = document) {
      root.querySelectorAll(".sp-hero-box").forEach(box => {
        const art = box.firstElementChild;
        if (!art || !box.clientWidth || !box.clientHeight) return;
        art.style.transform = "none";
        const scale = Math.min(1, (box.clientWidth - 4) / Math.max(1, art.scrollWidth), (box.clientHeight - 4) / Math.max(1, art.scrollHeight));
        art.style.transform = `scale(${Math.max(0.1, scale)})`;
      });
      root.querySelectorAll(".apk-group-entry").forEach(row => {
        for (const el of row.children) {
          el.style.zoom = "1";
          if (!row.clientHeight || !el.clientHeight) continue;
          const available = row.clientHeight - 6;
          if (el.scrollHeight > available) el.style.zoom = String(Math.max(0.35, available / el.scrollHeight));
        }
      });
      root.querySelectorAll(".apk-center, .apk-group-hero").forEach(box => {
        const art = box.querySelector(".apk-graphic");
        if (!art || !box.clientWidth || !box.clientHeight) return;
        art.style.zoom = "1";
        const tag = box.querySelector(".apk-group-tag");
        const style = getComputedStyle(box);
        const availableW = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const availableH = box.classList.contains("apk-group-hero")
          ? box.parentElement.clientHeight - (tag ? tag.offsetHeight + 5 : 0) - 8
          : box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        const width = Math.max(art.scrollWidth, art.offsetWidth);
        const height = Math.max(art.scrollHeight, art.offsetHeight);
        const scale = Math.min(1, availableW / Math.max(1, width), availableH / Math.max(1, height));
        art.style.zoom = String(Math.max(0.25, scale));
      });
    }

    function updateLiveApkPreview() {
      const previewData = {
        type: apkType,
        digits: document.getElementById("apkPercentVal").value.trim() || "20",
        layout: document.getElementById("apkBogoLayout").value.trim() || "1+1",
        label: document.getElementById("apkBogoLabel").value.trim() || "GRATIS",
        prefix: document.getElementById("apkOnezlPre").value.trim() || "DRUGI ZA",
        amount: document.getElementById("apkOnezlAmt").value.trim() || "1 ZŁ",
        customMain: document.getElementById("apkCustomMain").value.trim() || "-50 ZŁ",
        customSub: document.getElementById("apkCustomSub").value.trim(),
        brand: document.getElementById("apkBrand").value.trim() || "ADIDAS",
        until: document.getElementById("apkUntil").value.trim() || "02.12",
        note: document.getElementById("apkNote").value.trim() || "buty"
      };
      const preview = document.getElementById("liveApkPreviewContainer");
      const matching = apkPromos.filter(p => apkOfferKey(p) === apkOfferKey(previewData));
      const previewEntries = [...matching.slice(0, 5), previewData];
      preview.innerHTML = previewEntries.length === 1 ? `<div class="apk-single-shell">${buildApkSingleHTML(previewData, true)}</div>` : buildApkGroupHTML(previewEntries, true);
      fitPromoGraphics(preview);
    }

    function addApkPromo(e) {
      e.preventDefault();
      const brandEl = document.getElementById("apkBrand");
      const untilEl = document.getElementById("apkUntil");
      const noteEl = document.getElementById("apkNote");

      const brand = brandEl.value.trim();
      if (!brand) return;

      const entry = {
        id: Date.now() + Math.random(),
        type: apkType,
        brand,
        until: untilEl.value.trim(),
        note: noteEl.value.trim()
      };

      if (apkType === "percent") {
        const raw = document.getElementById("apkPercentVal").value.trim().replace(/[-%\s]/g, "");
        if (!raw) {
          showToast("Podaj wartość procentową rabatu APK.");
          return;
        }
        entry.digits = raw;
        entry.summary = `-${raw}%`;
      } else if (apkType === "bogo") {
        const layout = document.getElementById("apkBogoLayout").value.trim();
        const label = document.getElementById("apkBogoLabel").value.trim() || "GRATIS";
        if (!layout) {
          showToast("Podaj układ wielosztuk (np. 1+1).");
          return;
        }
        entry.layout = layout;
        entry.label = label;
        entry.summary = `${layout} ${label}`;
      } else if (apkType === "onezl") {
        const prefix = document.getElementById("apkOnezlPre").value.trim() || "DRUGI ZA";
        const amount = document.getElementById("apkOnezlAmt").value.trim() || "1 ZŁ";
        entry.prefix = prefix;
        entry.amount = amount;
        entry.summary = `${prefix} ${amount}`;
      } else {
        const customMain = document.getElementById("apkCustomMain").value.trim();
        const customSub = document.getElementById("apkCustomSub").value.trim();
        if (!customMain) {
          showToast("Podaj główny napis promocji APK.");
          return;
        }
        entry.customMain = customMain;
        entry.customSub = customSub;
        entry.summary = customMain;
      }

      apkPromos.push(entry);

      brandEl.value = "";
      untilEl.value = "";
      noteEl.value = "";
      document.getElementById("apkPercentVal").value = "";
      document.getElementById("apkBogoLayout").value = "";
      document.getElementById("apkCustomMain").value = "";
      document.getElementById("apkCustomSub").value = "";
      brandEl.focus();

      updateLiveApkPreview();
      renderPromoQueues();
      renderPromoSheet();
    }

    function removeApkPromo(id) {
      apkPromos = apkPromos.filter((x) => x.id !== id);
      updateLiveApkPreview();
      renderPromoQueues();
      renderPromoSheet();
    }

    // =========================================================================
    // ZAKŁADKA 2B: POZIOMA PROMOCJA SKLEPOWA (ŚCIĄGAWKA PRZY KASIE)
    // =========================================================================
    function setStoreType(type) {
      storeType = type;
      document.querySelectorAll("#spTypeSegments .segment-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.type === type);
      });
      document.getElementById("spFieldsPercent").style.display = type === "percent" ? "block" : "none";
      document.getElementById("spFieldsBogo").style.display = type === "bogo" ? "grid" : "none";
      document.getElementById("spFieldsOnezl").style.display = type === "onezl" ? "grid" : "none";
      document.getElementById("spFieldsCustom").style.display = type === "custom" ? "grid" : "none";
      updateLiveStorePreview();
    }

    function toggleAllBrandsMode() {
      const isAll = document.getElementById("spAllBrands").checked;
      document.getElementById("spBrandsInputGroup").style.display = isAll ? "none" : "block";
      updateLiveStorePreview();
    }

    function addTempBrand() {
      const input = document.getElementById("spBrandInput");
      const val = input.value.trim();
      if (!val) return;
      tempBrands.push(val);
      input.value = "";
      input.focus();
      renderTempBrands();
      updateLiveStorePreview();
    }

    function removeTempBrand(index) {
      tempBrands.splice(index, 1);
      renderTempBrands();
      updateLiveStorePreview();
    }

    function renderTempBrands() {
      const container = document.getElementById("tempBrandsChips");
      container.innerHTML = tempBrands
        .map(
          (b, idx) => `
            <span class="brand-chip">
              ${escapeHTML(b)}
              <button type="button" onclick="removeTempBrand(${idx})">&times;</button>
            </span>
          `
        )
        .join("");
    }

    function buildBangSVG() {
      return `
        <svg class="sp-bang-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="20" cy="20" r="17.5" fill="none" stroke="#000000" stroke-width="2.6" />
          <path d="M19.8 8.2 L26.6 8.2 L21.6 24.4 L16.2 24.4 Z" fill="#000000" />
          <circle cx="17.6" cy="30.2" r="3.1" fill="#000000" />
        </svg>
      `;
    }

    function buildStoreHeroHTML(sp) {
      if (sp.type === "percent") {
        const digits = String(sp.digits || "30").replace(/[-%\s]/g, "") || "30";
        return `
          <div class="hero-percent">
            <span class="hero-minus-bar"></span>
            <span class="hero-digits-wrap">
              <span class="hero-digits">${escapeHTML(digits)}</span>
              <span class="hero-pct-sign"><span class="hero-pct-ink">%</span></span>
            </span>
          </div>
        `;
      }
      if (sp.type === "bogo") {
        const layoutFormatted = escapeHTML(sp.layout || "1+1").replace(/\+/g, '<span class="hero-bogo-plus">+</span>');
        return `
          <div class="hero-bogo">
            <div class="hero-bogo-digits">${layoutFormatted}</div>
            <div class="hero-bogo-stamp">${escapeHTML(sp.label || "GRATIS")}</div>
          </div>
        `;
      }
      if (sp.type === "onezl") {
        const amtMatch = String(sp.amount || "1 ZŁ").trim().match(/^(\d+[.,]?\d*)\s*(.*)$/);
        const numPart = amtMatch ? amtMatch[1] : "1";
        const unitPart = amtMatch && amtMatch[2] ? amtMatch[2].toUpperCase() : "ZŁ";
        return `
          <div class="hero-onezl">
            <div class="hero-onezl-pre">${escapeHTML(sp.prefix || "DRUGI ZA")}</div>
            <div class="hero-onezl-main">
              <span class="hero-onezl-num">${escapeHTML(numPart)}</span>
              <span class="hero-onezl-unit">${escapeHTML(unitPart)}</span>
            </div>
          </div>
        `;
      }
      return `
        <div>
          <div class="hero-custom-main">${escapeHTML(sp.customMain || "BEZ VAT")}</div>
          ${sp.customSub ? `<div class="hero-custom-sub">${escapeHTML(sp.customSub)}</div>` : ""}
        </div>
      `;
    }

    function buildStoreStripHTML(sp) {
      let showBrandsHeader = false;
      let rightBodyHTML = "";

      if (sp.allBrands) {
        rightBodyHTML = `<div class="sp-all-stamp">NA WSZYSTKO</div>`;
      } else if (sp.brands && sp.brands.length > 0) {
        showBrandsHeader = true;
        const isGrid2 = sp.brands.length > 3;
        const cls = isGrid2 ? "sp-brands-grid-2" : "sp-brands-list-single";
        rightBodyHTML = `
          <div class="${cls}">
            ${sp.brands.map((b) => `<div class="sp-brand-name">${escapeHTML(b)}</div>`).join("")}
          </div>
        `;
      } else {
        rightBodyHTML = `<div class="sp-brands-list-single"><div class="sp-brand-name">—</div></div>`;
      }

      return `
        <div class="store-strip-card ${stripHeightClass}">
          <!-- Strefa LEWA: wyśrodkowana, bez podkreślnika i bez ikony -->
          <div class="sp-zone-left">
            <div class="sp-title">${escapeHTML(sp.name || "LIKWIDACJA")}</div>
            ${sp.subtitle ? `<div class="sp-subtitle">${escapeHTML(sp.subtitle)}</div>` : ""}
            ${sp.until ? `<div class="sp-until">${escapeHTML(sp.until)}</div>` : ""}
          </div>

          <!-- Strefa ŚRODKOWA -->
          <div class="sp-zone-center">
            <div class="sp-hero-box">
              ${buildStoreHeroHTML(sp)}
            </div>
            ${sp.condMain ? `<div class="sp-cond-main">${escapeHTML(sp.condMain)}</div>` : ""}
            ${sp.condSub ? `<div class="sp-cond-sub">${escapeHTML(sp.condSub)}</div>` : ""}
          </div>

          <!-- Strefa PRAWA -->
          <div class="sp-zone-right">
            ${showBrandsHeader ? `<div class="sp-brands-header">Promocja obejmuje marki:</div>` : ""}
            <div class="sp-brands-body">
              ${rightBodyHTML}
            </div>
          </div>
        </div>
      `;
    }

    function updateLiveStorePreview() {
      const isAll = document.getElementById("spAllBrands").checked;
      const previewBrands = isAll
        ? []
        : tempBrands.length > 0
        ? tempBrands
        : ["IGUANA", "BRUGI", "AST", "MAGNUM"];

      const previewData = {
        name: document.getElementById("spName").value.trim() || "LIKWIDACJA",
        subtitle: document.getElementById("spSubtitle").value.trim() || "KOLEKCJI SKLEPU",
        until: document.getElementById("spSideNote").value.trim(),
        type: storeType,
        digits: document.getElementById("spPercentVal").value.trim() || "30",
        layout: document.getElementById("spBogoLayout").value.trim() || "1+1",
        label: document.getElementById("spBogoLabel").value.trim() || "GRATIS",
        prefix: document.getElementById("spOnezlPre").value.trim() || "DRUGI ZA",
        amount: document.getElementById("spOnezlAmt").value.trim() || "1 ZŁ",
        customMain: document.getElementById("spCustomMain").value.trim() || "BEZ VAT",
        customSub: document.getElementById("spCustomSub").value.trim(),
        condMain: document.getElementById("spCondMain").value.trim() || "przy zakupie za min. 100 zł*",
        condSub: document.getElementById("spCondSub").value.trim() || "Dotyczy także przecen.",
        allBrands: isAll,
        brands: previewBrands
      };

      const preview = document.getElementById("liveStorePreviewContainer");
      preview.innerHTML = buildStoreStripHTML(previewData);
      fitPromoGraphics(preview);
    }

    function addStorePromo(e) {
      e.preventDefault();
      const nameEl = document.getElementById("spName");
      const subtitleEl = document.getElementById("spSubtitle");
      const untilEl = document.getElementById("spSideNote");
      const condMainEl = document.getElementById("spCondMain");
      const condSubEl = document.getElementById("spCondSub");
      const allBrandsEl = document.getElementById("spAllBrands");
      const brandInputEl = document.getElementById("spBrandInput");

      if (!allBrandsEl.checked && brandInputEl.value.trim()) {
        tempBrands.push(brandInputEl.value.trim());
        brandInputEl.value = "";
      }

      const name = nameEl.value.trim();
      if (!name) return;

      const entry = {
        id: Date.now() + Math.random(),
        name,
        subtitle: subtitleEl.value.trim(),
        until: untilEl.value.trim(),
        type: storeType,
        condMain: condMainEl.value.trim(),
        condSub: condSubEl.value.trim(),
        allBrands: allBrandsEl.checked,
        brands: allBrandsEl.checked ? [] : [...tempBrands]
      };

      if (storeType === "percent") {
        const raw = document.getElementById("spPercentVal").value.trim().replace(/[-%\s]/g, "");
        if (!raw) {
          showToast("Podaj wartość procentową rabatu.");
          return;
        }
        entry.digits = raw;
        entry.summary = `-${raw}%`;
      } else if (storeType === "bogo") {
        const layout = document.getElementById("spBogoLayout").value.trim();
        const label = document.getElementById("spBogoLabel").value.trim() || "GRATIS";
        if (!layout) {
          showToast("Podaj układ wielosztuk (np. 1+1).");
          return;
        }
        entry.layout = layout;
        entry.label = label;
        entry.summary = `${layout} ${label}`;
      } else if (storeType === "onezl") {
        const prefix = document.getElementById("spOnezlPre").value.trim() || "DRUGI ZA";
        const amount = document.getElementById("spOnezlAmt").value.trim() || "1 ZŁ";
        entry.prefix = prefix;
        entry.amount = amount;
        entry.summary = `${prefix} ${amount}`;
      } else {
        const customMain = document.getElementById("spCustomMain").value.trim();
        const customSub = document.getElementById("spCustomSub").value.trim();
        if (!customMain) {
          showToast("Podaj główny napis oferty.");
          return;
        }
        entry.customMain = customMain;
        entry.customSub = customSub;
        entry.summary = customMain;
      }

      storePromos.push(entry);

      nameEl.value = "";
      subtitleEl.value = "";
      untilEl.value = "";
      document.getElementById("spPercentVal").value = "";
      document.getElementById("spBogoLayout").value = "";
      document.getElementById("spCustomMain").value = "";
      document.getElementById("spCustomSub").value = "";
      condMainEl.value = "";
      condSubEl.value = "";
      allBrandsEl.checked = false;
      tempBrands = [];
      toggleAllBrandsMode();
      renderTempBrands();
      updateLiveStorePreview();

      renderPromoQueues();
      renderPromoSheet();
    }

    function removeStorePromo(id) {
      storePromos = storePromos.filter((x) => x.id !== id);
      renderPromoQueues();
      renderPromoSheet();
    }

    function changeStripHeight() {
      stripHeightClass = document.getElementById("stripHeightSelect").value;
      updateLiveStorePreview();
      renderPromoSheet();
    }

    function renderPromoQueues() {
      document.getElementById("apkCountBadge").textContent = apkPromos.length + " szt.";
      document.getElementById("storePromoCountBadge").textContent = storePromos.length + " szt.";

      const apkList = document.getElementById("apkQueueList");
      if (apkPromos.length === 0) {
        apkList.innerHTML = `<div style="text-align:center; color:#4b5563; font-size:11px; padding:6px 0;">Brak promocji APK w kolejce.</div>`;
      } else {
        apkList.innerHTML = apkPromos
          .map(
            (p) => `
              <div class="queue-item">
                <div class="queue-item-info">
                  <div class="queue-item-name">${escapeHTML(p.brand)} — <strong>${escapeHTML(p.summary)}</strong></div>
                  <div class="queue-item-meta">${[p.until, p.note].filter(Boolean).map(escapeHTML).join(" | ") || "Brak uwag"}</div>
                </div>
                <button type="button" class="del-btn" onclick="removeApkPromo(${p.id})">&times;</button>
              </div>
            `
          )
          .join("");
      }

      const spList = document.getElementById("storePromoQueueList");
      if (storePromos.length === 0) {
        spList.innerHTML = `<div style="text-align:center; color:#4b5563; font-size:11px; padding:6px 0;">Brak pasków sklepowych w kolejce.</div>`;
      } else {
        spList.innerHTML = storePromos
          .map(
            (sp) => `
              <div class="queue-item">
                <div class="queue-item-info">
                  <div class="queue-item-name">${escapeHTML(sp.name)} (<strong>${escapeHTML(sp.summary)}</strong>)</div>
                  <div class="queue-item-meta">${sp.allBrands ? "NA WSZYSTKO" : escapeHTML(sp.brands.join(", ")) || "Bez listy marek"}</div>
                </div>
                <button type="button" class="del-btn" onclick="removeStorePromo(${sp.id})">&times;</button>
              </div>
            `
          )
          .join("");
      }
    }

    function renderPromoSheet() {
      const container = document.getElementById("promoSheetContainer");
      document.getElementById("statApkCount").textContent = `APK: ${apkPromos.length}`;
      document.getElementById("statStorePromoCount").textContent = `Paski sklepowe: ${storePromos.length}`;
      if (!apkPromos.length && !storePromos.length) {
        container.innerHTML = `<div class="empty-state"><h3>Arkusz promocji jest pusty</h3><p>Dodaj promocje APK lub paski sklepowe. Oferty APK o identycznych warunkach zostaną połączone w grupy.</p></div>`;
        return;
      }

      const grouped = new Map();
      for (const promo of apkPromos) {
        const key = apkOfferKey(promo);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(promo);
      }

      const apkItems = [];
      for (const entries of grouped.values()) {
        for (let i = 0; i < entries.length; i += 27) {
          const chunk = entries.slice(i, i + 27);
          apkItems.push({ kind: chunk.length === 1 ? "single" : "group", entries: chunk, height: chunk.length === 1 ? 30 : apkGroupHeight(chunk.length) });
        }
      }

      const pages = [];
      let current = [];
      let used = 0;
      const capacity = 276.5;
      function append(html, height) {
        const gap = current.length ? 2 : 0;
        if (used + gap + height > capacity && current.length) {
          pages.push(current);
          current = [];
          used = 0;
        }
        if (current.length) used += 2;
        current.push(html);
        used += height;
      }

      // A4: 210 mm minus 2 x 12 mm padding = 186 mm. Keep singles at
      // their original 26 mm and reserve at least 60 mm for each group.
      // Any remaining space is shared by the groups in that row.
      const apkRowWidth = 186;
      const apkGap = 2;
      let apkRow = [], apkRowUsed = 0;
      function appendApkRow() {
        if (!apkRow.length) return;
        const rowHeight = Math.max(...apkRow.map(item => item.height));
        const rowHtml = apkRow.map(item => item.kind === "single"
          ? `<div class="apk-single-shell">${buildApkSingleHTML(item.entries[0])}</div>`
          : buildApkGroupHTML(item.entries, false, rowHeight)).join("");
        append(`<div class="apk-print-row">${rowHtml}</div>`, rowHeight);
        apkRow = [];
        apkRowUsed = 0;
      }
      for (const item of apkItems) {
        const minWidth = item.kind === "single" ? 26 : 60;
        if (apkRow.length && apkRowUsed + apkGap + minWidth > apkRowWidth) appendApkRow();
        apkRowUsed += (apkRow.length ? apkGap : 0) + minWidth;
        apkRow.push(item);
      }
      appendApkRow();

      for (const sp of storePromos) append(buildStoreStripHTML(sp), Number(stripHeightClass.slice(2)));
      if (current.length) pages.push(current);
      container.innerHTML = pages.map(page => `<div class="a4-page promo-a4">${page.join("")}</div>`).join("");
      fitPromoGraphics(container);
    }

    // Inicjalizacja aplikacji
    window.addEventListener("DOMContentLoaded", () => {
      updateLiveLabelPreview();
      renderQueue();
      renderSheet();
      updateLiveApkPreview();
      updateLiveStorePreview();
      renderPromoQueues();
      renderPromoSheet();
    });

    window.addEventListener("beforeprint", () => {
      if (activeTab === "labels") fitAllPrices();
      else fitPromoGraphics();
    });

    window.addEventListener("resize", () => {
      if (activeTab === "labels") {
        fitAllPrices();
      } else fitPromoGraphics();
    });
  