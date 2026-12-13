(function () {
  'use strict';

  const TOKEN_KEY = 'agripulse_jwt_token';

  const state = {
    lang: 'en',
    activeView: 'exchange',
    token: localStorage.getItem(TOKEN_KEY) || null,
    user: null,
    listings: [],
    mobilenetModel: null,
    lastFeatures: null,
    valuationChart: null,
    logisticsChart: null,
  };

  // ==================== API HELPER & TOAST ====================

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (state.token) {
      headers.Authorization = 'Bearer ' + state.token;
    }
    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || 'Request failed (' + res.status + ')');
    }
    return data;
  }

  function showToast(message) {
    const el = document.getElementById('globalToast');
    el.textContent = message;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.add('hidden'), 4200);
  }

  function formatNPR(val) {
    return 'NPR ' + Math.round(Number(val) || 0).toLocaleString('en-US');
  }

  // ==================== BILINGUAL LANGUAGE ENGINE ====================

  function applyLanguage() {
    const isNe = state.lang === 'ne';
    document.getElementById('langEnBtn').classList.toggle('active', !isNe);
    document.getElementById('langNeBtn').classList.toggle('active', isNe);

    document.getElementById('tickerLabel').textContent = isNe
      ? 'राष्ट्रिय थोक बजार दर'
      : 'NATIONAL WHOLESALE FEED';
    document.getElementById('brandKicker').textContent = isNe
      ? 'नेपाल राष्ट्रिय कृषि व्यापार तथा बजार सूचना प्रणाली'
      : 'NATIONAL AGRICULTURAL TRADE & INTELLIGENCE PORTAL';

    document.querySelectorAll('[data-en][data-ne]').forEach((el) => {
      el.textContent = el.getAttribute(isNe ? 'data-ne' : 'data-en');
    });

    renderHeaderAuth();
    renderRoleWorkspace();
  }

  // ==================== AUTHENTICATION ====================

  function renderHeaderAuth() {
    const slot = document.getElementById('authHeaderSlot');
    const roleStat = document.getElementById('statRoleMode');

    if (!state.user) {
      slot.innerHTML =
        '<button type="button" id="openAuthModalBtn" class="btn btn-primary">' +
        (state.lang === 'ne' ? 'साइन इन / दर्ता' : 'Sign In / Register') +
        '</button>';
      document
        .getElementById('openAuthModalBtn')
        .addEventListener('click', openAuthModal);
      roleStat.textContent =
        state.lang === 'ne' ? 'सार्वजनिक अवलोकन' : 'Public Observer';
      return;
    }

    const roleLabel =
      state.user.role === 'farmer'
        ? state.lang === 'ne'
          ? 'प्रमाणित किसान / सहकारी'
          : 'Verified Farmer / Co-op'
        : state.lang === 'ne'
        ? 'व्यावसायिक खरिदकर्ता'
        : 'Verified Commercial Buyer';

    roleStat.textContent = roleLabel;

    slot.innerHTML =
      '<div class="user-pill">' +
        '<div class="user-meta">' +
          '<strong>' + state.user.full_name + ' ✓</strong>' +
          '<span>' + roleLabel + ' · ' + state.user.district + '</span>' +
        '</div>' +
        '<button type="button" id="logoutBtn" class="btn btn-sm btn-outline">' +
          (state.lang === 'ne' ? 'बाहिरिनुहोस्' : 'Sign Out') +
        '</button>' +
      '</div>';

    document.getElementById('logoutBtn').addEventListener('click', () => {
      state.token = null;
      state.user = null;
      localStorage.removeItem(TOKEN_KEY);
      renderHeaderAuth();
      renderRoleWorkspace();
      loadListings();
      loadOffers();
      showToast('Signed out from AgriPulse Exchange.');
    });
  }

  function openAuthModal() {
    document.getElementById('authModal').classList.remove('hidden');
  }

  function closeAuthModal() {
    document.getElementById('authModal').classList.add('hidden');
  }

  async function completeAuth(authData) {
    state.token = authData.access_token;
    state.user = authData.user;
    localStorage.setItem(TOKEN_KEY, state.token);
    closeAuthModal();
    renderHeaderAuth();
    renderRoleWorkspace();
    await Promise.all([loadListings(), loadOffers(), loadAIHistory()]);
    showToast('Authenticated as ' + state.user.full_name + ' (' + state.user.role.toUpperCase() + ').');
  }

  async function demoLogin(role) {
    try {
      const data = await apiFetch('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      await completeAuth(data);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function restoreSession() {
    if (!state.token) return;
    try {
      const data = await apiFetch('/api/auth/me');
      state.user = data.user;
    } catch (_e) {
      state.token = null;
      state.user = null;
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  // ==================== ROLE WORKSPACE & MARKETPLACE ====================

  function renderRoleWorkspace() {
    const box = document.getElementById('roleWorkspace');
    if (!state.user) {
      box.innerHTML =
        '<div class="panel-head" style="margin-bottom:0">' +
          '<div>' +
            '<h2 class="panel-title">' +
              (state.lang === 'ne'
                ? 'व्यापार गर्न प्रमाणित खातामा प्रवेश गर्नुहोस्'
                : 'Sign In to Trade on AgriPulse National Exchange') +
            '</h2>' +
            '<p class="panel-sub">' +
              (state.lang === 'ne'
                ? 'किसानले बाली सूचीकृत गर्न र खरिदकर्ताले सिधै बोलपत्र पेश गर्न १-क्लिक डेमो प्रयोग गर्नुहोस्।'
                : 'Use 1-Click Demo Login to test posting harvest lots as a Farmer or submitting B2B purchase contracts as a Buyer.') +
            '</p>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" id="wsDemoFarmer" class="btn btn-emerald btn-sm">Login as Verified Farmer</button>' +
            '<button type="button" id="wsDemoBuyer" class="btn btn-primary btn-sm">Login as Commercial Buyer</button>' +
          '</div>' +
        '</div>';

      document.getElementById('wsDemoFarmer').addEventListener('click', () => demoLogin('farmer'));
      document.getElementById('wsDemoBuyer').addEventListener('click', () => demoLogin('buyer'));
      return;
    }

    if (state.user.role === 'farmer') {
      box.innerHTML =
        '<div class="panel-head">' +
          '<div>' +
            '<h2 class="panel-title">Farmer Cooperative Desk — ' + state.user.organization_name + ' <span class="seal-verified">✓ Verified Cooperative</span></h2>' +
            '<p class="panel-sub">Publish verified harvest lots with auto-suggested fair market valuation and manage incoming wholesale bids below.</p>' +
          '</div>' +
          '<button type="button" id="openAIScannerShortcut" class="btn btn-outline-emerald btn-sm">Open AI Crop Doctor</button>' +
        '</div>' +
        '<form id="postListingForm" class="filters-grid" style="margin-bottom:0">' +
          '<div class="field"><label>Crop</label>' +
            '<select id="postCrop">' +
              '<option value="Paddy (Rice)">Paddy (Rice)</option>' +
              '<option value="Wheat">Wheat</option>' +
              '<option value="Tomato">Tomato</option>' +
              '<option value="Lentils (Pulses)">Lentils (Pulses)</option>' +
              '<option value="Potato">Potato</option>' +
              '<option value="Maize">Maize</option>' +
            '</select>' +
          '</div>' +
          '<div class="field"><label>Variety</label><input id="postVariety" required value="Mansuli Grade-A" /></div>' +
          '<div class="field"><label>Quantity (kg)</label><input id="postQty" type="number" min="50" step="50" required value="2500" /></div>' +
          '<div class="field"><label>Quality Grade</label>' +
            '<select id="postGrade"><option value="Grade A">Grade A</option><option value="Export">Export</option><option value="Standard">Standard</option></select>' +
          '</div>' +
          '<div class="field"><label>District</label>' +
            '<select id="postDistrict"><option value="Chitwan">Chitwan</option><option value="Jhapa">Jhapa</option><option value="Kavre">Kavre</option><option value="Morang">Morang</option><option value="Kaski">Kaski</option></select>' +
          '</div>' +
          '<div class="field"><label>Harvest Date</label><input id="postDate" type="date" required value="2026-12-13" /></div>' +
          '<div class="field"><label>Asking Price (NPR/kg)</label><input id="postPrice" type="number" step="0.5" min="1" required value="45.0" /></div>' +
          '<div class="field" style="justify-content:flex-end;gap:6px">' +
            '<button type="button" id="suggestPriceBtn" class="btn btn-outline btn-sm">Auto-Suggest Fair Price</button>' +
            '<button type="submit" class="btn btn-emerald btn-sm">Publish Harvest Lot</button>' +
          '</div>' +
        '</form>';

      document.getElementById('postDistrict').value = state.user.district || 'Chitwan';
      document.getElementById('openAIScannerShortcut').addEventListener('click', () => switchView('diagnostics'));

      document.getElementById('suggestPriceBtn').addEventListener('click', async () => {
        const crop = document.getElementById('postCrop').value;
        const grade = document.getElementById('postGrade').value;
        const qty = document.getElementById('postQty').value || 1000;
        const district = document.getElementById('postDistrict').value;
        try {
          const data = await apiFetch(
            '/api/market-rates?crop=' + encodeURIComponent(crop) +
            '&grade=' + encodeURIComponent(grade) +
            '&quantity_kg=' + encodeURIComponent(qty) +
            '&district=' + encodeURIComponent(district)
          );
          document.getElementById('postPrice').value = data.valuation.recommended_price_npr;
          showToast('Fair wholesale price suggested: NPR ' + data.valuation.recommended_price_npr + '/kg');
        } catch (err) {
          showToast(err.message);
        }
      });

      document.getElementById('postListingForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await apiFetch('/api/listings', {
            method: 'POST',
            body: JSON.stringify({
              crop_name: document.getElementById('postCrop').value,
              variety: document.getElementById('postVariety').value,
              quantity_kg: Number(document.getElementById('postQty').value),
              asking_price_npr: Number(document.getElementById('postPrice').value),
              harvest_date: document.getElementById('postDate').value,
              quality_grade: document.getElementById('postGrade').value,
              district: document.getElementById('postDistrict').value,
            }),
          });
          showToast('New harvest lot published to National Exchange.');
          await loadListings();
        } catch (err) {
          showToast(err.message);
        }
      });
      return;
    }

    // Buyer Workspace
    box.innerHTML =
      '<div class="panel-head" style="margin-bottom:0">' +
        '<div>' +
          '<h2 class="panel-title">Commercial Buyer Procurement Desk — ' + state.user.organization_name + ' <span class="seal-verified">✓ PAN Verified</span></h2>' +
          '<p class="panel-sub">Filter verified harvest lots below and click "Submit Bid" to issue direct B2B purchase contracts.</p>' +
        '</div>' +
        '<span class="badge badge-navy">Institutional Buyer Active</span>' +
      '</div>';
  }

  async function loadListings() {
    const params = new URLSearchParams({
      crop: document.getElementById('filterCrop').value,
      district: document.getElementById('filterDistrict').value,
      grade: document.getElementById('filterGrade').value,
    });
    const minQty = document.getElementById('filterMinQty').value;
    if (minQty) params.set('min_qty', minQty);

    try {
      const data = await apiFetch('/api/listings?' + params.toString());
      state.listings = data.listings || [];
      renderListingsTable();
    } catch (err) {
      showToast(err.message);
    }
  }

  function renderListingsTable() {
    const tbody = document.getElementById('listingsTableBody');
    const activeLots = state.listings.filter((l) => l.status === 'active');
    const totalKg = activeLots.reduce((s, l) => s + l.quantity_kg, 0);

    document.getElementById('statActiveLots').textContent = String(activeLots.length);
    document.getElementById('statTotalKg').textContent = totalKg.toLocaleString('en-US') + ' kg';

    tbody.innerHTML = '';
    if (!state.listings.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#64748b;padding:20px">No harvest lots match selected filters.</td></tr>';
      return;
    }

    state.listings.forEach((item) => {
      const tr = document.createElement('tr');
      const dryBadgeClass =
        item.dry_status === 'green' ? 'badge-green' : item.dry_status === 'red' ? 'badge-red' : 'badge-amber';
      const statusBadge =
        item.status === 'active'
          ? '<span class="badge badge-green">ACTIVE</span>'
          : '<span class="badge badge-slate">SOLD</span>';

      let actionHtml = '<span class="cell-sub">Contract Closed</span>';
      if (item.status === 'active') {
        if (state.user && state.user.role === 'buyer') {
          actionHtml =
            '<button type="button" class="btn btn-emerald btn-sm bid-open-btn" data-id="' + item.id + '">Submit Bid</button>';
        } else if (state.user && state.user.role === 'farmer' && item.farmer_id === state.user.id) {
          actionHtml =
            '<span class="badge badge-navy">' + item.pending_offers + ' Pending Bid(s)</span>';
        } else {
          actionHtml =
            '<button type="button" class="btn btn-outline btn-sm bid-login-btn">Buyer Bid</button>';
        }
      }

      tr.innerHTML =
        '<td><div class="cell-main">#' + item.id + ' · ' + item.crop_name + '</div><div class="cell-sub">' + item.variety + '</div></td>' +
        '<td><div class="cell-main">' + item.organization_name + '</div><div class="seal-verified">' + (item.verified ? '✓ Verified Co-op' : '') + ' · ' + item.farmer_name + '</div></td>' +
        '<td><div class="cell-main">' + item.district + '</div><div class="cell-sub">Cut: ' + item.harvest_date + '</div></td>' +
        '<td><div><span class="badge badge-navy">' + item.quality_grade + '</span></div><div style="margin-top:4px"><span class="badge ' + dryBadgeClass + '">' + item.dry_certification + '</span></div></td>' +
        '<td class="num"><strong>' + item.quantity_kg.toLocaleString('en-US') + '</strong></td>' +
        '<td class="num"><strong>NPR ' + item.asking_price_npr.toFixed(1) + '</strong></td>' +
        '<td>' + statusBadge + '</td>' +
        '<td>' + actionHtml + '</td>';

      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.bid-open-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listing = state.listings.find((l) => l.id === Number(btn.getAttribute('data-id')));
        if (!listing) return;
        document.getElementById('bidListingId').value = String(listing.id);
        document.getElementById('bidPrice').value = String(listing.asking_price_npr);
        document.getElementById('bidQty').value = String(listing.quantity_kg);
        document.getElementById('bidQty').max = String(listing.quantity_kg);
        document.getElementById('bidListingSummary').textContent =
          'Lot #' + listing.id + ': ' + listing.crop_name + ' (' + listing.variety + ') · ' +
          listing.quantity_kg + ' kg @ Asking NPR ' + listing.asking_price_npr + '/kg · ' + listing.district;
        document.getElementById('bidModal').classList.remove('hidden');
      });
    });

    tbody.querySelectorAll('.bid-login-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        showToast('Sign in as a Commercial Buyer to submit B2B bids.');
        openAuthModal();
      });
    });
  }

  async function loadOffers() {
    const panel = document.getElementById('offersLedgerPanel');
    const tbody = document.getElementById('offersTableBody');
    if (!state.user) {
      panel.classList.add('hidden');
      return;
    }

    try {
      const data = await apiFetch('/api/offers');
      const rows = state.user.role === 'farmer' ? data.incoming : data.outgoing;
      panel.classList.remove('hidden');
      document.getElementById('offersLedgerTitle').textContent =
        state.user.role === 'farmer'
          ? 'Incoming Buyer Purchase Bids (Farmer Settlement Desk)'
          : 'My Submitted B2B Purchase Contracts';

      tbody.innerHTML = '';
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#64748b;padding:16px">No active bids yet.</td></tr>';
        return;
      }

      rows.forEach((o) => {
        const tr = document.createElement('tr');
        const stBadge =
          o.status === 'accepted'
            ? '<span class="badge badge-green">ACCEPTED</span>'
            : o.status === 'rejected'
            ? '<span class="badge badge-red">REJECTED</span>'
            : '<span class="badge badge-amber">PENDING</span>';

        const counterparty =
          state.user.role === 'farmer'
            ? '<div class="cell-main">' + o.buyer_org + '</div><div class="seal-verified">✓ ' + o.buyer_name + '</div>'
            : '<div class="cell-main">' + o.farmer_org + '</div><div class="cell-sub">' + o.farmer_name + '</div>';

        let actionCell = '<span class="cell-sub">' + o.status.toUpperCase() + '</span>';
        if (state.user.role === 'farmer' && o.status === 'pending') {
          actionCell =
            '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-emerald btn-sm offer-act-btn" data-id="' + o.id + '" data-act="accept">Accept</button>' +
              '<button type="button" class="btn btn-outline btn-sm offer-act-btn" data-id="' + o.id + '" data-act="counter" data-price="' + o.offered_price_npr + '">Counter</button>' +
              '<button type="button" class="btn btn-danger btn-sm offer-act-btn" data-id="' + o.id + '" data-act="reject">Reject</button>' +
            '</div>';
        }

        tr.innerHTML =
          '<td><strong>CTR-' + o.id + '</strong></td>' +
          '<td><div class="cell-main">' + o.crop_name + ' (#' + o.listing_id + ')</div><div class="cell-sub">' + o.district + '</div></td>' +
          '<td>' + counterparty + '</td>' +
          '<td class="num">' + o.quantity_kg.toLocaleString('en-US') + '</td>' +
          '<td class="num"><strong>NPR ' + o.offered_price_npr.toFixed(1) + '</strong></td>' +
          '<td class="num"><strong>' + formatNPR(o.total_value_npr) + '</strong></td>' +
          '<td>' + (o.transport_included ? '<span class="badge badge-navy">Buyer Pickup</span>' : '<span class="badge badge-slate">Ex-Farm</span>') + '</td>' +
          '<td>' + stBadge + '</td>' +
          '<td>' + actionCell + '</td>';

        tbody.appendChild(tr);
      });

      tbody.querySelectorAll('.offer-act-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const offerId = btn.getAttribute('data-id');
          const act = btn.getAttribute('data-act');
          const body = { action: act };
          if (act === 'counter') {
            const cur = Number(btn.getAttribute('data-price')) || 45;
            const input = window.prompt('Enter Counter-Offer Price (NPR/kg):', String(cur + 1.5));
            if (!input) return;
            body.counter_price_npr = Number(input);
          }
          try {
            const resp = await apiFetch('/api/offers/' + offerId, {
              method: 'PATCH',
              body: JSON.stringify(body),
            });
            showToast(resp.message);
            await Promise.all([loadListings(), loadOffers()]);
          } catch (err) {
            showToast(err.message);
          }
        });
      });
    } catch (err) {
      showToast(err.message);
    }
  }

  // ==================== VIEW 2: LIVE CROP VALUATION ====================

  async function loadMarketRatesAndValuation() {
    const crop = document.getElementById('valCrop').value;
    const grade = document.getElementById('valGrade').value;
    const qty = document.getElementById('valQuantity').value || 1500;
    const district = document.getElementById('valDistrict').value;

    try {
      const data = await apiFetch(
        '/api/market-rates?crop=' + encodeURIComponent(crop) +
        '&grade=' + encodeURIComponent(grade) +
        '&quantity_kg=' + encodeURIComponent(qty) +
        '&district=' + encodeURIComponent(district)
      );

      // Update Live Scrolling Ticker
      const tickerItems = data.ticker
        .map((t) => {
          const cls = t.up ? 'delta-up' : 'delta-down';
          return (
            '<span class="ticker-item">' +
              '<strong>' + t.crop + ' (' + t.hub + ')</strong> ' +
              'NPR ' + t.price_npr + '/kg ' +
              '<span class="' + cls + '">' + t.delta + '</span>' +
            '</span>'
          );
        })
        .join('');
      document.getElementById('marketTickerTrack').innerHTML = tickerItems + tickerItems;

      // Update Valuation KPIs
      const val = data.valuation;
      document.getElementById('valFairPrice').textContent = 'NPR ' + val.recommended_price_npr + ' / kg';
      document.getElementById('valTotalValue').textContent = formatNPR(val.estimated_total_npr);
      document.getElementById('valBestHub').textContent =
        val.best_hub.hub + ' (' + formatNPR(val.best_hub.net_profit_npr) + ')';

      const advBox = document.getElementById('valTimingBox');
      advBox.className = 'advisory-box status-' + val.harvest_advisory.status;
      document.getElementById('valTimingText').textContent =
        state.lang === 'ne' ? val.harvest_advisory.verdict_ne : val.harvest_advisory.verdict_en;

      // Render Hub Comparison Table
      const hubBody = document.getElementById('valHubTableBody');
      hubBody.innerHTML = '';
      val.hub_comparison.forEach((h, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td><strong>' + h.hub + '</strong> ' +
            (idx === 0 ? '<span class="badge badge-green">OPTIMAL</span>' : '') +
            (h.cold_chain ? ' <span class="badge badge-navy">Cold Chain</span>' : '') +
          '</td>' +
          '<td class="num">NPR ' + h.unit_price_npr + '</td>' +
          '<td class="num">' + h.transit_hrs + ' h</td>' +
          '<td class="num">' + h.spoilage_pct + '%</td>' +
          '<td class="num">' + formatNPR(h.transport_npr) + '</td>' +
          '<td class="num"><strong>' + formatNPR(h.net_profit_npr) + '</strong></td>';
        hubBody.appendChild(tr);
      });

      // Render Official Bulletin Table
      const bulBody = document.getElementById('marketBulletinBody');
      bulBody.innerHTML = '';
      data.market_prices.forEach((p) => {
        const tr = document.createElement('tr');
        const demBadge =
          p.demand_index === 'High'
            ? 'badge-green'
            : p.demand_index === 'Surplus'
            ? 'badge-amber'
            : 'badge-navy';
        tr.innerHTML =
          '<td><strong>' + p.crop_name + '</strong></td>' +
          '<td>' + p.hub_name + '</td>' +
          '<td class="num">' + p.min_price_npr + '</td>' +
          '<td class="num">' + p.max_price_npr + '</td>' +
          '<td class="num"><strong>NPR ' + p.modal_price_npr + '</strong></td>' +
          '<td><span class="badge ' + demBadge + '">' + p.demand_index + '</span></td>';
        bulBody.appendChild(tr);
      });

      // Render 7-Day Price Trend Chart
      renderValuationChart(val.trend_7day);
    } catch (err) {
      showToast(err.message);
    }
  }

  function renderValuationChart(trend) {
    const ctx = document.getElementById('valuationTrendChart').getContext('2d');
    const labels = trend.map((d) => d.day);
    const prices = trend.map((d) => d.price_npr);

    if (state.valuationChart) {
      state.valuationChart.data.labels = labels;
      state.valuationChart.data.datasets[0].data = prices;
      state.valuationChart.update();
      return;
    }

    state.valuationChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Fair Wholesale Rate (NPR/kg)',
            data: prices,
            borderColor: '#047857',
            backgroundColor: 'rgba(4, 120, 87, 0.12)',
            borderWidth: 2.5,
            tension: 0.25,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: true } },
        scales: { y: { beginAtZero: false } },
      },
    });
  }

  // ==================== VIEW 3: AI / ML CROP DIAGNOSTICS ====================

  async function initMobileNet() {
    const badge = document.getElementById('mlModelStatus');
    try {
      if (window.mobilenet) {
        state.mobilenetModel = await window.mobilenet.load({ version: 2, alpha: 1.0 });
        badge.textContent = 'TF.js MobileNet v2 Ready';
        badge.className = 'badge badge-green';
      } else {
        badge.textContent = 'Canvas Vision Engine Ready';
        badge.className = 'badge badge-navy';
      }
    } catch (_e) {
      badge.textContent = 'Canvas Vision Engine Ready';
      badge.className = 'badge badge-navy';
    }
  }

  function drawSampleLeaf(sampleType) {
    const canvas = document.getElementById('leafCanvas');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 224, 224);

    // Draw botanical leaf silhouette
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(112, 112, 62, 92, 0.25, 0, Math.PI * 2);
    ctx.clip();

    if (sampleType === 'chlorosis') {
      ctx.fillStyle = '#ca8a04';
    } else if (sampleType === 'blight') {
      ctx.fillStyle = '#3f6212';
    } else if (sampleType === 'rust') {
      ctx.fillStyle = '#4d7c0f';
    } else {
      ctx.fillStyle = '#15803d';
    }
    ctx.fillRect(0, 0, 224, 224);

    // Midrib vein
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(88, 22);
    ctx.lineTo(136, 202);
    ctx.stroke();

    // Add pathology lesions
    if (sampleType === 'blight') {
      ctx.fillStyle = '#291d14';
      for (let i = 0; i < 24; i++) {
        const x = 60 + ((i * 37) % 105);
        const y = 38 + ((i * 53) % 145);
        ctx.beginPath();
        ctx.arc(x, y, 7 + (i % 6), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sampleType === 'rust') {
      ctx.fillStyle = '#c2410c';
      for (let i = 0; i < 36; i++) {
        const x = 62 + ((i * 29) % 100);
        const y = 40 + ((i * 47) % 140);
        ctx.beginPath();
        ctx.arc(x, y, 4 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sampleType === 'chlorosis') {
      ctx.fillStyle = '#eab308';
      for (let i = 0; i < 18; i++) {
        const x = 65 + ((i * 31) % 95);
        const y = 45 + ((i * 41) % 135);
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    analyzeCanvasAndRunML();
  }

  async function analyzeCanvasAndRunML() {
    const canvas = document.getElementById('leafCanvas');
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, 224, 224).data;

    let leafPixels = 0;
    let greenCnt = 0;
    let yellowCnt = 0;
    let necroticCnt = 0;
    let rustCnt = 0;
    let contrastSum = 0;

    for (let i = 0; i < imgData.length; i += 4) {
      const r = imgData[i];
      const g = imgData[i + 1];
      const b = imgData[i + 2];

      // Exclude near-white background canvas pixels
      if (r > 230 && g > 230 && b > 230) continue;
      leafPixels++;

      if (r < 85 && g < 80 && b < 75) {
        necroticCnt++;
      } else if (r > 150 && g > 45 && g < 125 && b < 70) {
        rustCnt++;
      } else if (r > 140 && g > 125 && b < 90) {
        yellowCnt++;
      } else if (g >= r && g >= b) {
        greenCnt++;
      }

      if (i >= 4) {
        const prevLum = (imgData[i - 4] + imgData[i - 3] + imgData[i - 2]) / 3;
        const curLum = (r + g + b) / 3;
        contrastSum += Math.abs(curLum - prevLum);
      }
    }

    const denom = Math.max(1, leafPixels);
    const greenVitality = Math.min(1, greenCnt / denom);
    const yellowingRatio = Math.min(1, yellowCnt / denom);
    const necroticDensity = Math.min(1, necroticCnt / denom);
    const rustSpotRatio = Math.min(1, rustCnt / denom);
    const blightTexture = Math.min(1, (contrastSum / denom) / 40);

    let mobilenetClasses = [];
    if (state.mobilenetModel) {
      try {
        const preds = await state.mobilenetModel.classify(canvas);
        mobilenetClasses = preds.map((p) => p.className + ' (' + Math.round(p.probability * 100) + '%)');
      } catch (_e) {
        mobilenetClasses = [];
      }
    }

    state.lastFeatures = {
      green_vitality: Number(greenVitality.toFixed(3)),
      yellowing_ratio: Number(yellowingRatio.toFixed(3)),
      necrotic_density: Number(necroticDensity.toFixed(3)),
      rust_spot_ratio: Number(rustSpotRatio.toFixed(3)),
      blight_texture: Number(blightTexture.toFixed(3)),
      mobilenet_top_classes: mobilenetClasses,
    };

    document.getElementById('featGreen').textContent = (greenVitality * 100).toFixed(1) + '%';
    document.getElementById('featYellow').textContent = (yellowingRatio * 100).toFixed(1) + '%';
    document.getElementById('featNecrotic').textContent = (necroticDensity * 100).toFixed(1) + '%';
    document.getElementById('featRust').textContent = (rustSpotRatio * 100).toFixed(1) + '%';
    document.getElementById('featTexture').textContent = (blightTexture * 100).toFixed(1) + '%';
  }

  async function submitAIDiagnosis() {
    if (!state.lastFeatures) {
      drawSampleLeaf('blight');
    }
    const cropName = document.getElementById('aiCropSelect').value;
    const qty = Number(document.getElementById('aiLotQty').value) || 1000;

    try {
      const data = await apiFetch('/api/ai/diagnose', {
        method: 'POST',
        body: JSON.stringify({
          crop_name: cropName,
          quantity_kg: qty,
          ...state.lastFeatures,
        }),
      });

      document.getElementById('aiConditionTitle').textContent = data.detected_condition;
      const sevBadge = document.getElementById('aiSeverityBadge');
      sevBadge.textContent = data.severity.toUpperCase();
      sevBadge.className =
        'badge ' +
        (data.severity === 'High'
          ? 'badge-red'
          : data.severity === 'Moderate'
          ? 'badge-amber'
          : 'badge-green');

      document.getElementById('aiConfidenceVal').textContent = data.confidence_score + '%';
      document.getElementById('aiYieldSaved').textContent = data.yield_saved_kg + ' kg';
      document.getElementById('aiValueSaved').textContent = formatNPR(data.value_saved_npr);
      document.getElementById('aiTreatmentPlan').textContent = data.treatment_plan;

      const tagsBox = document.getElementById('aiMobileNetTags');
      tagsBox.innerHTML = (data.mobilenet_tags || [])
        .map((t) => '<span class="badge badge-navy">MobileNet: ' + t + '</span>')
        .join('');

      await loadAIHistory();
      showToast('Pathology report saved to database.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function loadAIHistory() {
    try {
      const data = await apiFetch('/api/ai/history');
      const tbody = document.getElementById('aiHistoryBody');
      tbody.innerHTML = '';
      data.history.forEach((h) => {
        const cls =
          h.severity === 'High' ? 'badge-red' : h.severity === 'Moderate' ? 'badge-amber' : 'badge-green';
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td><strong>' + h.crop_name + '</strong></td>' +
          '<td>' + h.detected_condition + '</td>' +
          '<td>' + h.confidence_score + '%</td>' +
          '<td><span class="badge ' + cls + '">' + h.severity + '</span></td>';
        tbody.appendChild(tr);
      });
    } catch (_e) {
      // Ignore silent load errors
    }
  }

  // ==================== VIEW 4: POST-HARVEST LOGISTICS ====================

  async function loadLogistics() {
    const district = document.getElementById('logisticsDistrictSelect').value;
    try {
      const data = await apiFetch('/api/logistics?district=' + encodeURIComponent(district));
      const w = data.weather;

      document.getElementById('logisticsVerdictTitle').textContent =
        district + ' 3-Dry-Day Forecast (' + w.temp_c + '°C Ambient)';
      document.getElementById('logisticsVerdictSub').textContent =
        state.lang === 'ne' ? w.verdict_ne : w.verdict_en;

      const daysGrid = document.getElementById('logisticsDaysGrid');
      daysGrid.innerHTML = '';
      w.days.forEach((d) => {
        const card = document.createElement('div');
        card.className = 'day-pill-card ' + (d.dry ? 'dry' : 'wet');
        card.innerHTML =
          '<div class="cell-main">' + d.day + '</div>' +
          '<div class="cell-sub">' + d.temp_c + '°C · RH ' + d.humidity + '%</div>' +
          '<div style="margin:4px 0;font-weight:700">Rain ' + d.rain_pct + '%</div>' +
          '<span class="badge ' + (d.dry ? 'badge-green' : 'badge-red') + '">' +
            (d.dry ? 'DRY WINDOW' : 'WET RISK') +
          '</span>';
        daysGrid.appendChild(card);
      });

      const millBody = document.getElementById('logisticsMillBody');
      millBody.innerHTML = '';
      data.mill_slots.forEach((s) => {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td><div class="cell-main">' + s.facility + '</div><div class="cell-sub">' + s.hub + ' Hub</div></td>' +
          '<td><div>' + s.day + '</div><div class="cell-sub">' + s.window + '</div></td>' +
          '<td class="num"><strong>' + s.remaining_mt + ' / ' + s.capacity_mt + ' MT</strong></td>' +
          '<td><button type="button" class="btn btn-emerald btn-sm book-slot-btn" data-id="' + s.id + '" ' +
            (s.remaining_mt < 2 ? 'disabled' : '') + '>Book 2 MT</button></td>';
        millBody.appendChild(tr);
      });

      millBody.querySelectorAll('.book-slot-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const resp = await apiFetch('/api/logistics/book', {
              method: 'POST',
              body: JSON.stringify({ slot_id: btn.getAttribute('data-id'), quantity_mt: 2.0 }),
            });
            showToast(resp.message);
            loadLogistics();
          } catch (err) {
            showToast(err.message);
          }
        });
      });

      renderLogisticsChart(data.spoilage_curve);
    } catch (err) {
      showToast(err.message);
    }
  }

  function renderLogisticsChart(curve) {
    const ctx = document.getElementById('logisticsSpoilageChart').getContext('2d');
    const labels = curve.map((c) => c.hour);
    const amb = curve.map((c) => c.tomato_ambient);
    const cold = curve.map((c) => c.tomato_cold);
    const wet = curve.map((c) => c.paddy_wet_queue);

    if (state.logisticsChart) {
      state.logisticsChart.data.labels = labels;
      state.logisticsChart.data.datasets[0].data = amb;
      state.logisticsChart.data.datasets[1].data = cold;
      state.logisticsChart.data.datasets[2].data = wet;
      state.logisticsChart.update();
      return;
    }

    state.logisticsChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Perishable Ambient Spoilage %',
            data: amb,
            borderColor: '#b91c1c',
            borderWidth: 2,
            tension: 0.25,
          },
          {
            label: 'Cold-Chain Hub Spoilage %',
            data: cold,
            borderColor: '#047857',
            borderWidth: 2.5,
            tension: 0.25,
          },
          {
            label: 'Wet Grain Queue Rot %',
            data: wet,
            borderColor: '#b45309',
            borderDash: [5, 4],
            borderWidth: 2,
            tension: 0.25,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, max: 100 } },
      },
    });
  }

  // ==================== NAVIGATION & INITIALIZATION ====================

  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-tab').forEach((t) => {
      t.classList.toggle('active', t.getAttribute('data-view') === viewName);
    });
    document.querySelectorAll('.portal-view').forEach((v) => {
      v.classList.toggle('active', v.id === 'view-' + viewName);
    });

    if (viewName === 'valuation' && state.valuationChart) state.valuationChart.resize();
    if (viewName === 'logistics' && state.logisticsChart) state.logisticsChart.resize();
  }

  async function init() {
    // Language toggle
    document.getElementById('langEnBtn').addEventListener('click', () => {
      state.lang = 'en';
      applyLanguage();
      loadMarketRatesAndValuation();
      loadLogistics();
    });
    document.getElementById('langNeBtn').addEventListener('click', () => {
      state.lang = 'ne';
      applyLanguage();
      loadMarketRatesAndValuation();
      loadLogistics();
    });

    // Nav tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    // Auth modal wiring
    document.getElementById('quickDemoSwitchBtn').addEventListener('click', openAuthModal);
    document.getElementById('closeAuthModalBtn').addEventListener('click', closeAuthModal);
    document.getElementById('demoFarmerBtn').addEventListener('click', () => demoLogin('farmer'));
    document.getElementById('demoBuyerBtn').addEventListener('click', () => demoLogin('buyer'));

    document.getElementById('authTabLogin').addEventListener('click', () => {
      document.getElementById('authTabLogin').classList.add('active');
      document.getElementById('authTabRegister').classList.remove('active');
      document.getElementById('loginForm').classList.remove('hidden');
      document.getElementById('registerForm').classList.add('hidden');
    });

    document.getElementById('authTabRegister').addEventListener('click', () => {
      document.getElementById('authTabRegister').classList.add('active');
      document.getElementById('authTabLogin').classList.remove('active');
      document.getElementById('registerForm').classList.remove('hidden');
      document.getElementById('loginForm').classList.add('hidden');
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: document.getElementById('loginEmail').value,
            password: document.getElementById('loginPassword').value,
          }),
        });
        await completeAuth(data);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            role: document.getElementById('regRole').value,
            district: document.getElementById('regDistrict').value,
            full_name: document.getElementById('regFullName').value,
            organization_name: document.getElementById('regOrgName').value,
            email: document.getElementById('regEmail').value,
            phone: document.getElementById('regPhone').value,
            password: document.getElementById('regPassword').value,
          }),
        });
        await completeAuth(data);
      } catch (err) {
        showToast(err.message);
      }
    });

    // Bid modal wiring
    document.getElementById('closeBidModalBtn').addEventListener('click', () => {
      document.getElementById('bidModal').classList.add('hidden');
    });

    document.getElementById('bidForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const resp = await apiFetch('/api/offers', {
          method: 'POST',
          body: JSON.stringify({
            listing_id: Number(document.getElementById('bidListingId').value),
            offered_price_npr: Number(document.getElementById('bidPrice').value),
            quantity_kg: Number(document.getElementById('bidQty').value),
            transport_included: document.getElementById('bidTransport').checked,
          }),
        });
        document.getElementById('bidModal').classList.add('hidden');
        showToast(resp.message);
        await Promise.all([loadListings(), loadOffers()]);
      } catch (err) {
        showToast(err.message);
      }
    });

    // Marketplace filters
    ['filterCrop', 'filterDistrict', 'filterGrade', 'filterMinQty'].forEach((id) => {
      document.getElementById(id).addEventListener('change', loadListings);
    });

    // Valuation calculator
    document.getElementById('runValuationBtn').addEventListener('click', loadMarketRatesAndValuation);
    ['valCrop', 'valGrade', 'valDistrict'].forEach((id) => {
      document.getElementById(id).addEventListener('change', loadMarketRatesAndValuation);
    });

    // AI Crop Diagnostics
    document.getElementById('leafPhotoInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.getElementById('leafCanvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 224, 224);
        ctx.drawImage(img, 0, 0, 224, 224);
        analyzeCanvasAndRunML();
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });

    document.querySelectorAll('[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        drawSampleLeaf(btn.getAttribute('data-sample'));
      });
    });

    document.getElementById('runDiagnoseBtn').addEventListener('click', submitAIDiagnosis);

    // Logistics district selector
    document.getElementById('logisticsDistrictSelect').addEventListener('change', loadLogistics);

    // Initial boot sequence
    await restoreSession();
    applyLanguage();
    initMobileNet();
    drawSampleLeaf('blight');
    await Promise.all([
      loadListings(),
      loadOffers(),
      loadMarketRatesAndValuation(),
      loadAIHistory(),
      loadLogistics(),
    ]);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
