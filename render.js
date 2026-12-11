/* ============================= RENDER ROOT ============================= */
function render(){
  const root = document.getElementById('root');
  let html = '';
  if(state.screen==='loading') html = renderLoading();
  else if(state.screen==='config-missing') html = renderConfigMissing();
  else if(state.screen==='login') html = renderAuth();
  else if(state.screen==='years') html = renderShellScreen(renderYears());
  else if(state.screen==='clients') html = renderShellScreen(renderClients());
  else if(state.screen==='profits') html = renderShellScreen(renderProfits());
  else if(state.screen==='client') html = renderShellScreen(renderClientDetail());
  html += renderModal();
  html += renderCardMenu();
  root.innerHTML = html;
}

function renderLoading(){
  return `
  <div class="auth-wrap">
    <div class="loading-brand">
      <div class="auth-mark"><img src="${LOGO_DATA_URI}" alt="${BRAND_NAME} logo"></div>
      <div class="loading-title">${BRAND_NAME}</div>
    </div>
  </div>`;
}

function renderConfigMissing(){
  return `
  <div class="auth-wrap">
    <div class="auth-card" style="max-width:480px;">
      <div class="auth-logo">
        <div class="auth-mark"><img src="${LOGO_DATA_URI}" alt="${BRAND_NAME} logo"></div>
        <div><div class="auth-title">Firebase not connected yet</div></div>
      </div>
      <div style="color:var(--ink-dim);font-size:14px;line-height:1.7;">
        This app needs to be connected to a Firebase project before it can store data.
        Open this file's code, find the <code style="color:var(--gold-deep);">firebaseConfig</code> section near the top of the &lt;script&gt;, and paste in your project's config values.
        See the setup guide for the exact steps.
      </div>
    </div>
  </div>`;
}

/* ============================= AUTH SCREEN ============================= */
function renderAuth(){
  const isSetup = state.firstSetupNeeded;
  const activeTheme = THEMES.find(t=>t.id===state.theme) || THEMES[0];
  return `
  <div class="auth-wrap">
    <div style="width:100%;max-width:410px;">
      <div class="theme-switcher no-print ${state.themeMenuOpen?'open':''}">
        <button type="button" class="theme-trigger" data-action="toggle-theme-menu">
          <span class="theme-trigger-swatch" style="background:${activeTheme.swatch};"></span>
          ${activeTheme.name}
          <span class="chevron">\u25be</span>
        </button>
        ${state.themeMenuOpen? `
          <div class="theme-menu-overlay" data-action="close-theme-menu"></div>
          <div class="theme-dropdown">
            ${THEMES.map(th=>`
              <div class="theme-item" data-action="select-theme" data-theme="${th.id}">
                <div class="theme-item-swatch" style="background:${th.swatch};"></div>
                <div class="theme-item-text">
                  <div class="theme-item-name">${th.name}</div>
                  <div class="theme-item-desc">${th.desc}</div>
                </div>
                ${state.theme===th.id? `<span class="theme-item-check">\u2713</span>`:''}
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-mark"><img src="${LOGO_DATA_URI}" alt="${BRAND_NAME} logo"></div>
          <div>
            <div class="auth-title">${BRAND_NAME}</div>
          </div>
        </div>
        ${state.authError? `<div class="err-msg">${esc(state.authError)}</div>`:''}
        ${isSetup ? `
          <form data-form="create-owner">
            <div class="field"><label>Email</label><input name="email" type="email" autocomplete="off" required></div>
            <div class="field"><label>Password</label><input name="password" type="password" required minlength="6"></div>
            <div class="field"><label>Confirm Password</label><input name="confirm" type="password" required minlength="6"></div>
            <button class="btn btn-primary" type="submit">Create owner login</button>
          </form>
          <div class="auth-switch">This creates the first login for this ledger. After this, the app will only show a plain login \u2014 add staff logins later from the Firebase Console (Authentication \u2192 Add user).</div>
        ` : `
          <form data-form="login">
            <div class="field"><label>Email</label><input name="email" type="email" autocomplete="off" required></div>
            <div class="field"><label>Password</label><input name="password" type="password" required></div>
            <button class="btn btn-primary" type="submit">Log in</button>
          </form>
        `}
        </div>
      </div>
    </div>
  `;
}

/* ============================= SHELL (topbar + breadcrumb) ============================= */
function renderShellScreen(inner){
  const y = currentYear();
  const c = currentClient();
  let crumbs = `<span class="seg" data-action="goto-years">Years</span>`;
  if(y){ crumbs += `<span class="sep">/</span><span class="seg" data-action="goto-clients" data-id="${y.id}">${y.year}</span>`; }
  if(c){ crumbs += `<span class="sep">/</span><span class="current">${esc(c.name)}</span>`; }

  return `
  <div class="topbar no-print">
    <div class="brand">
      <div class="brand-mark"><img src="${LOGO_DATA_URI}" alt="${BRAND_NAME} logo"></div>
      <div class="brand-text">
        <div class="brand-name">${BRAND_NAME}</div>
        <div class="breadcrumb">${crumbs}</div>
      </div>
    </div>
    <div class="topbar-right">
      <span class="userchip">Signed in as <b>${esc(state.currentUser.username)}</b><span class="badge-role">${state.currentUser.role}</span></span>
      ${isOwner()? `<button class="btn btn-ghost btn-sm" data-action="open-manage-users">Manage users</button>`:''}
      <button class="btn btn-ghost btn-sm" data-action="logout">Log out</button>
    </div>
  </div>
  <div class="shell">${inner}</div>`;
}

/* ============================= YEARS SCREEN ============================= */
function renderYears(){
  const sorted = [...state.years].sort((a,b)=>b.year-a.year);
  return `
  <div class="page-head">
    <div>
      <div class="page-eyebrow">Step 1 of 3</div>
      <div class="page-title">Select a year</div>
    </div>
    <div class="page-actions">
      <button class="btn btn-primary" data-action="open-add-year">+ Add new year</button>
    </div>
  </div>
  <div class="grid">
    ${sorted.map(y=>`
      <div class="card year-card" data-action="goto-clients" data-id="${y.id}">
        <button type="button" class="card-kebab-btn no-print" data-action="open-card-menu" data-kind="year" data-id="${y.id}" title="More options" aria-label="More options">&#8942;</button>
        <div class="year-num">${y.year}</div>
        <div class="year-status ${y.status==='Closed'?'closed':''}">${y.status}</div>
      </div>
    `).join('')}
    <div class="card add-card" data-action="open-add-year">
      <div class="plus">+</div>
      <div style="font-size:13px;">Add new year</div>
    </div>
  </div>
  ${sorted.length===0? `<div class="empty-state"><div class="big">No years yet</div>Add your first year to begin recording clients and ledgers.</div>`:''}
  `;
}

/* ============================= CLIENTS SCREEN ============================= */
function renderClients(){
  const y = currentYear();
  const list = (state.clients[state.currentYearId]||[]);
  const q = state.clientSearch.trim().toLowerCase();
  const filtered = q? list.filter(c=>c.name.toLowerCase().includes(q)) : list;

  const withTotals = filtered.map(c=>({c, cash: netCashBalance(c), silver: netSilverBalance(c)}));

  return `
  <div class="page-head">
    <div>
      <button type="button" class="back-btn no-print" data-action="goto-years">&larr; Back to Years</button>
      <div class="page-eyebrow">Step 2 of 3 \u00b7 Year ${y? y.year:''}</div>
      <div class="page-title">Clients</div>
    </div>
    <div class="page-actions">
      <input class="search-input no-print" placeholder="Search client..." value="${esc(state.clientSearch)}" data-bind="client-search">
      <button class="btn btn-ghost" data-action="open-reports">Reports</button>
      <button class="btn btn-ghost" data-action="goto-profits">Profits</button>
      ${y && isOwner()? `<button class="btn btn-ghost" data-action="toggle-year-status" data-id="${y.id}">${y.status==='Closed'?'Reopen year':'Close year'}</button>`:''}
      <button class="btn btn-primary" data-action="open-add-client">+ Add new client</button>
    </div>
  </div>
  ${y && y.status==='Closed'? `<div class="banner">This year is closed. Data is read-only until it's reopened by the owner.</div>`:''}
  <div class="grid">
    ${withTotals.map(({c,cash,silver})=>`
      <div class="card client-card" data-action="goto-client" data-id="${c.id}">
        ${!yearClosed()? `<button type="button" class="card-kebab-btn no-print" data-action="open-card-menu" data-id="${c.id}" title="More options" aria-label="More options">&#8942;</button>`:''}
        <div class="client-name">${esc(c.name)}</div>
        <div class="client-meta">
          <span>Silver bal: ${silver===0? fmtG(0) : (silver>0? '+':'')+fmtG(silver)}</span>
          <span class="${cash>=0?'pos':'neg'}">${cash>=0? 'Owes you '+fmtINR(cash) : 'You owe '+fmtINR(Math.abs(cash))}</span>
        </div>
      </div>
    `).join('')}
    ${!yearClosed()? `<div class="card add-card" data-action="open-add-client"><div class="plus">+</div><div style="font-size:13px;">Add new client</div></div>`:''}
  </div>
  ${filtered.length===0? `<div class="empty-state"><div class="big">${q? 'No matching clients':'No clients yet'}</div>${q? 'Try a different search.':'Add your first client for this year.'}</div>`:''}
  `;
}

/* ============================= PROFITS SCREEN ============================= */
function renderProfits(){
  const y = currentYear();
  const year = y ? y.year : '';
  const summary = profitSummary(state.clients[state.currentYearId]||[], year);
  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  return `
  <div class="page-head profits-head">
    <div>
      <button type="button" class="back-btn no-print" data-action="goto-clients">&larr; Back to Clients</button>
      <div class="page-eyebrow">Year ${year} · Automatically calculated</div>
      <div class="page-title">Profits</div>
    </div>
    <div class="profits-note">Based on all Silver Sent transactions in ${year}</div>
  </div>
  <div class="profit-stat-grid">
    <div class="profit-stat-card">
      <div class="stat-label">Total Earnings</div>
      <div class="profit-stat-value num">${fmtINR(summary.totalEarnings)}</div>
      <div class="stat-sub">Across all clients</div>
    </div>
    <div class="profit-stat-card">
      <div class="stat-label">Total Pairs Made</div>
      <div class="profit-stat-value num">${summary.totalPairs.toLocaleString('en-IN',{maximumFractionDigits:2})}</div>
      <div class="stat-sub">Across all clients</div>
    </div>
  </div>
  <div class="profit-table-wrap">
    <div class="profit-table-title">
      <div>
        <div class="panel-title">Monthly profit breakdown</div>
        <div class="profit-table-caption">Only transactions dated in ${year} are included.</div>
      </div>
    </div>
    <div class="table-wrap">
      <table class="profit-table">
        <thead><tr><th>Month</th><th>Clients</th><th>Pairs Made</th><th>Total Earnings</th></tr></thead>
        <tbody>
          ${summary.rows.map(row=>`<tr>
            <td><span class="profit-month">${monthNames[row.index]}</span></td>
            <td class="num">${row.clients}</td>
            <td class="num">${row.pairs.toLocaleString('en-IN',{maximumFractionDigits:2})}</td>
            <td class="num profit-earnings">${fmtINR(row.earnings)}</td>
          </tr>`).join('')}
        </tbody>
        <tfoot><tr>
          <td>Year total</td><td>—</td>
          <td class="num">${summary.totalPairs.toLocaleString('en-IN',{maximumFractionDigits:2})}</td>
          <td class="num">${fmtINR(summary.totalEarnings)}</td>
        </tr></tfoot>
      </table>
    </div>
  </div>
  `;
}

/* ============================= CLIENT DETAIL ============================= */
function renderClientDetail(){
  const c = currentClient();
  if(!c){ return `<div class="empty-state">Client not found.</div>`; }
  const tabs = [['dashboard','Dashboard'],['silverSent','Silver Sent'],['silverReceived','Silver Received'],['moneyReceive','Money Receive'],['expenses','Expenses'],['bill','Bill']];
  let body = '';
  if(state.clientTab==='dashboard') body = renderDashboard();
  else if(state.clientTab==='silverSent') body = renderSilverSentTab();
  else if(state.clientTab==='silverReceived') body = renderSilverReceivedTab();
  else if(state.clientTab==='moneyReceive') body = renderMoneyReceiveTab();
  else if(state.clientTab==='expenses') body = renderExpensesTab();
  else if(state.clientTab==='bill') body = renderBillTab();

  return `
  <div class="page-head">
    <div>
      <button type="button" class="back-btn no-print" data-action="goto-clients">&larr; Back to Clients</button>
      <div class="page-eyebrow">Step 3 of 3</div>
      <div class="page-title">${esc(c.name)}</div>
    </div>
    <div class="page-actions no-print">
      <button class="btn btn-primary" data-action="open-pdf-export">Download PDF</button>
    </div>
  </div>
  ${yearClosed()? `<div class="banner">This year is closed. Entries here are read-only.</div>`:''}
  <div class="tabbar no-print">
    ${tabs.map(([k,label])=>`<div class="tab ${state.clientTab===k?'active':''}" data-action="set-tab" data-tab="${k}">${label}</div>`).join('')}
  </div>
  <div>${body}</div>
  `;
}

/* ---------- Dashboard ---------- */
function renderDashboard(){
  const l = currentLedger();
  const y = currentYear();
  const sentFinal = calcSilverSentFinal(l);
  const recvFinal = calcSilverReceivedFinal(l);
  const netSilver = netSilverBalance(l);
  const expenses = calcExpenses(l);
  const cash = netCashBalance(l);
  const tx = allTransactions(l).slice(0,5);
  const agg = monthlyAgg(l, y? y.year : new Date().getFullYear());
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const maxV = Math.max(1, ...agg.sent, ...agg.recv);
  const chartW = 720, chartH = 160, colW = chartW/12;

  const bars = months.map((m,i)=>{
    const sH = (agg.sent[i]/maxV)*(chartH-30);
    const rH = (agg.recv[i]/maxV)*(chartH-30);
    const x = i*colW;
    return `
      <rect x="${x+colW*0.18}" y="${chartH-20-sH}" width="${colW*0.28}" height="${sH}" fill="#A17E3E" rx="1.5"></rect>
      <rect x="${x+colW*0.52}" y="${chartH-20-rH}" width="${colW*0.28}" height="${rH}" fill="#D8CBB0" rx="1.5"></rect>
      <text x="${x+colW/2}" y="${chartH-4}" font-size="9" fill="#AA9F8B" text-anchor="middle" font-family="Inter, sans-serif">${m}</text>
    `;
  }).join('');

  const openingSilver = l.openingSilver||0;
  const openingCash = l.openingCash||0;

  return `
  ${(openingSilver!==0 || openingCash!==0)? `
  <div class="panel" style="margin-bottom:20px;">
    <div class="panel-title">Opening balance (carried forward)</div>
    <div style="font-size:13px;color:var(--ink-dim);line-height:1.9;">
      Opening silver balance: <b style="color:var(--ink);">${openingSilver>=0?'+':''}${fmtG(openingSilver)}</b><br>
      Opening cash balance: <b style="color:var(--ink);">${fmtINR(Math.abs(openingCash))}</b> ${openingCash>=0? '(client owes you)':'(you owe client)'}
    </div>
  </div>` : ''}
  <div class="stat-grid">
    <div class="stat-card"><div class="stat-label">Total Silver Sent</div><div class="stat-value num">${fmtG(sentFinal)}</div><div class="stat-sub">Purified weight, this year</div></div>
    <div class="stat-card"><div class="stat-label">Total Silver Received</div><div class="stat-value num">${fmtG(recvFinal)}</div><div class="stat-sub">Purified weight, this year</div></div>
    <div class="stat-card tone-${netSilver>=0?'pos':'neg'}"><div class="stat-label">Net Silver Balance</div><div class="stat-value num ${netSilver>=0?'pos':'neg'}">${netSilver>=0?'+':''}${fmtG(netSilver)}</div><div class="stat-flag ${netSilver>=0?'pos':'neg'}">${netSilver>=0? 'To Receive':'To Pay'}</div></div>
    <div class="stat-card"><div class="stat-label">Total Expenses</div><div class="stat-value num">${fmtINR(expenses)}</div><div class="stat-sub">Linked to this client</div></div>
    <div class="stat-card tone-${cash>=0?'pos':'neg'}"><div class="stat-label">Net Cash Balance</div><div class="stat-value num ${cash>=0?'pos':'neg'}">${fmtINR(Math.abs(cash))}</div><div class="stat-flag ${cash>=0?'pos':'neg'}">${cash>=0? 'To Receive':'To Pay'}</div></div>
  </div>

  <div class="panel">
    <div class="panel-title">Silver movement by month</div>
    <div class="legend">
      <span><span class="dot" style="background:#A17E3E;"></span>Silver sent</span>
      <span><span class="dot" style="background:#D8CBB0;"></span>Silver received</span>
    </div>
    <div class="chart-wrap"><svg viewBox="0 0 ${chartW} ${chartH}" width="100%" style="max-width:720px;">${bars}</svg></div>
  </div>

  <div class="panel">
    <div class="panel-title">Last 5 transactions</div>
    ${tx.length? tx.map(t=>`
      <div class="tx-row">
        <div class="tx-left"><span class="tx-tag ${t.type}">${t.label}</span><span class="tx-date">${fmtDate(t.date)}</span></div>
        <div class="tx-amt num tone-${t.type}">${t.amount!=null? fmtINR(t.amount) : t.sub}</div>
      </div>
    `).join('') : `<div style="color:var(--ink-dim);font-size:13px;">No transactions recorded yet.</div>`}
  </div>
  `;
}

/* ---------- Generic entry table renderer ---------- */
function renderEntryTable(cfg){
  const l = currentLedger();
  const entries = [...l[cfg.key]].sort((a,b)=> (b.date||'').localeCompare(a.date||''));
  const closed = yearClosed();
  return `
  <div class="table-wrap">
    <div class="total-bar">
      ${cfg.totals(l)}
      <div class="no-print">${!closed? `<button class="btn btn-primary btn-sm" data-action="open-add-entry" data-tab="${cfg.key}">+ Add entry</button>`:''}</div>
    </div>
    <table>
      <thead><tr>${cfg.columns.map(c=>`<th>${c}</th>`).join('')}<th class="no-print">Actions</th></tr></thead>
      <tbody>
        ${entries.length? entries.map(e=>cfg.row(e,closed)).join('') : `<tr><td colspan="${cfg.columns.length+1}" style="color:var(--ink-dim);">No entries yet.</td></tr>`}
      </tbody>
    </table>
  </div>`;
}

function renderSilverSentTab(){
  return renderEntryTable({
    key:'silverSent',
    columns:['Date','Weight','Purity','Final Wt.','Pair','Pair Price','Amount','Note'],
    totals:(l)=>`<div class="t-item">Total sent <b class="num">${fmtG(calcSilverSent(l))}</b></div><div class="t-item">Purified total <b class="num">${fmtG(calcSilverSentFinal(l))}</b></div><div class="t-item">Total amount <b class="num">${fmtINR(calcAmountFromSent(l))}</b></div>`,
    row:(e,closed)=>`<tr>
      <td>${fmtDate(e.date)}</td><td class="num">${fmtG(e.weight)}</td><td class="num">${e.purity}%</td><td class="num">${fmtG(e.finalWeight)}</td>
      <td class="num">${e.pair}</td><td class="num">${fmtINR(e.pairPrice)}</td><td class="num">${fmtINR(e.amount)}</td>
      <td class="note-cell">${esc(e.note)||'\u2014'}</td>
      <td class="no-print"><div class="row-actions">
        ${!closed? `<button class="btn icon-btn btn-ghost" data-action="open-edit-entry" data-tab="silverSent" data-id="${e.id}" title="Edit">\u270e</button>`:''}
        ${!closed && isOwner()? `<button class="btn icon-btn btn-danger" data-action="open-delete-entry" data-tab="silverSent" data-id="${e.id}" title="Delete">\u00d7</button>`:''}
      </div></td>
    </tr>`
  });
}

function renderSilverReceivedTab(){
  const l = currentLedger();
  return `
  <div class="table-wrap" style="margin-bottom:16px;">
    <div class="total-bar"><div class="t-item">Net balance (sent \u2212 received, purified) <b class="num">${fmtG(netSilverBalance(l))}</b></div></div>
  </div>
  ` + renderEntryTable({
    key:'silverReceived',
    columns:['Date','Weight','Purity','Final Wt.','Note'],
    totals:(l)=>`<div class="t-item">Total received <b class="num">${fmtG(calcSilverReceived(l))}</b></div><div class="t-item">Purified total <b class="num">${fmtG(calcSilverReceivedFinal(l))}</b></div>`,
    row:(e,closed)=>`<tr>
      <td>${fmtDate(e.date)}</td><td class="num">${fmtG(e.weight)}</td><td class="num">${e.purity}%</td><td class="num">${fmtG(e.finalWeight)}</td>
      <td class="note-cell">${esc(e.note)||'\u2014'}</td>
      <td class="no-print"><div class="row-actions">
        ${!closed? `<button class="btn icon-btn btn-ghost" data-action="open-edit-entry" data-tab="silverReceived" data-id="${e.id}" title="Edit">\u270e</button>`:''}
        ${!closed && isOwner()? `<button class="btn icon-btn btn-danger" data-action="open-delete-entry" data-tab="silverReceived" data-id="${e.id}" title="Delete">\u00d7</button>`:''}
      </div></td>
    </tr>`
  });
}

function renderMoneyReceiveTab(){
  return renderEntryTable({
    key:'moneyReceive',
    columns:['Date','Amount','Note'],
    totals:(l)=>`<div class="t-item">Total received <b class="num">${fmtINR(calcMoneyReceived(l))}</b></div>`,
    row:(e,closed)=>`<tr>
      <td>${fmtDate(e.date)}</td><td class="num">${fmtINR(e.amount)}</td>
      <td class="note-cell">${esc(e.note)||'\u2014'}</td>
      <td class="no-print"><div class="row-actions">
        ${!closed? `<button class="btn icon-btn btn-ghost" data-action="open-edit-entry" data-tab="moneyReceive" data-id="${e.id}" title="Edit">\u270e</button>`:''}
        ${!closed && isOwner()? `<button class="btn icon-btn btn-danger" data-action="open-delete-entry" data-tab="moneyReceive" data-id="${e.id}" title="Delete">\u00d7</button>`:''}
      </div></td>
    </tr>`
  });
}

function renderExpensesTab(){
  return renderEntryTable({
    key:'expenses',
    columns:['Date','Amount','Note'],
    totals:(l)=>`<div class="t-item">Total expenses <b class="num">${fmtINR(calcExpenses(l))}</b></div>`,
    row:(e,closed)=>`<tr>
      <td>${fmtDate(e.date)}</td><td class="num">${fmtINR(e.amount)}</td>
      <td class="note-cell">${esc(e.note)||'\u2014'}</td>
      <td class="no-print"><div class="row-actions">
        ${!closed? `<button class="btn icon-btn btn-ghost" data-action="open-edit-entry" data-tab="expenses" data-id="${e.id}" title="Edit">\u270e</button>`:''}
        ${!closed && isOwner()? `<button class="btn icon-btn btn-danger" data-action="open-delete-entry" data-tab="expenses" data-id="${e.id}" title="Delete">\u00d7</button>`:''}
      </div></td>
    </tr>`
  });
}
function renderBillTab(){
  return `
  <div class="panel">
    <div class="panel-title">Bill</div>
    <div style="color:var(--ink-dim);font-size:14px;line-height:1.7;">
      Bill panel is ready but we will Add this Feature in Future okay Tanmay.
    </div>
  </div>`;
}
/* ============================= CARD CONTEXT MENUS (client + year) ============================= */
function renderCardMenu(){
  if(!state.cardMenu) return '';
  const {kind, id, x, y} = state.cardMenu;

  if(kind==='year'){
    const yr = state.years.find(yy=>yy.id===id);
    if(!yr) return '';
    const hasOtherYears = state.years.some(yy=>yy.id!==id);
    let item;
    if(yr.status==='Closed'){
      item = `<div class="card-menu-item" style="color:var(--ink-faint);cursor:default;">Reopen year to carry forward</div>`;
    } else if(!hasOtherYears){
      item = `<div class="card-menu-item" style="color:var(--ink-faint);cursor:default;">No other years to carry forward from</div>`;
    } else {
      item = `<div class="card-menu-item" data-action="year-menu-carry-forward" data-id="${id}">&#8635; Carry forward balances</div>`;
    }
    return `
    <div class="card-menu-overlay no-print" data-action="close-card-menu"></div>
    <div class="card-menu no-print" style="left:${x}px; top:${y}px;">
      <div class="card-menu-title">${yr.year}</div>
      ${item}
    </div>`;
  }

  const list = state.clients[state.currentYearId]||[];
  const client = list.find(c=>c.id===id);
  if(!client) return '';
  return `
  <div class="card-menu-overlay no-print" data-action="close-card-menu"></div>
  <div class="card-menu no-print" style="left:${x}px; top:${y}px;">
    <div class="card-menu-title">${esc(client.name)}</div>
    <div class="card-menu-item" data-action="card-menu-edit" data-id="${id}">&#9998; Edit client</div>
    <div class="card-menu-item danger" data-action="card-menu-delete" data-id="${id}">&times; Delete client</div>
  </div>`;
}

/* ============================= MODALS ============================= */
function renderModal(){
  if(!state.modal) return '';
  const m = state.modal;
  let inner = '';
  if(m.type==='add-year') inner = modalAddYear();
  else if(m.type==='carry-forward') inner = modalCarryForward(m);
  else if(m.type==='add-client') inner = modalAddClient();
  else if(m.type==='edit-client') inner = modalEditClient(m);
  else if(m.type==='delete-client') inner = modalConfirmDeleteClient(m);
  else if(m.type==='manage-users') inner = modalManageUsers();
  else if(m.type==='add-entry' || m.type==='edit-entry') inner = modalEntryForm(m);
  else if(m.type==='delete-entry') inner = modalConfirmDeleteEntry(m);
  else if(m.type==='reports') inner = modalReports();
  else if(m.type==='pdf-export') inner = modalPdfExport();
  /* NOTE: no stopPropagation here — the overlay-close handler below already only
     closes the modal when the click target is exactly the overlay itself, so
     buttons inside the modal (Cancel, Save, Close, etc.) work correctly. */
  return `<div class="modal-overlay no-print" data-action="overlay-close">
    <div class="modal">${inner}</div>
  </div>`;
}

function modalAddYear(){
  const sorted = [...state.years].sort((a,b)=>b.year-a.year);
  const hasYears = sorted.length>0;
  return `
    <div class="modal-title">Add new year</div>
    <form data-form="add-year">
      <div class="field"><label>Year</label><input name="year" type="number" min="2000" max="2100" placeholder="e.g. 2027" required></div>
      <div class="field"><label>Opening balance (optional)</label><input name="opening" type="number" step="any" placeholder="0"></div>
      ${hasYears? `
        <div class="field-check">
          <input type="checkbox" name="carryForward" id="carryForwardChk" onchange="document.getElementById('sourceYearField').style.display=this.checked?'block':'none';">
          <label for="carryForwardChk">Carry forward client balances from a previous year</label>
        </div>
        <div class="field" id="sourceYearField" style="display:none;">
          <label>Carry forward from</label>
          <select name="sourceYearId">
            ${sorted.map(y=>`<option value="${y.id}">${y.year}</option>`).join('')}
          </select>
        </div>
        <div class="helper-text">This copies every client from the selected year into the new year. Each client's closing Net Silver Balance and Net Cash Balance become their Opening Balance for the new year. The previous year's records are left untouched.</div>
      `:''}
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Add year</button>
      </div>
    </form>`;
}

function modalCarryForward(m){
  const targetYear = state.years.find(y=>y.id===m.targetYearId);
  const sourceOptions = [...state.years].filter(y=>y.id!==m.targetYearId).sort((a,b)=>b.year-a.year);
  const targetLabel = targetYear ? targetYear.year : 'this year';

  if(sourceOptions.length===0){
    return `
      <div class="modal-title">Carry forward balances</div>
      <div style="color:var(--ink-dim);font-size:14px;line-height:1.6;">There are no other years yet to carry forward balances from.</div>
      <div class="modal-actions">
        <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
      </div>`;
  }

  return `
    <div class="modal-title">Carry forward balances into ${targetLabel}</div>
    <form data-form="carry-forward" data-target-year-id="${m.targetYearId}">
      <div class="field">
        <label>Carry forward from</label>
        <select name="sourceYearId">
          ${sourceOptions.map(y=>`<option value="${y.id}">${y.year}</option>`).join('')}
        </select>
      </div>
      <div class="helper-text">This copies every client from the selected year into ${targetLabel}. Each client's closing Net Silver Balance and Net Cash Balance become their Opening Balance here. The source year's records are left untouched. If a client from the selected year was already carried forward into ${targetLabel} before, doing this again will reset that client's ${targetLabel} entries back to just the opening balance.</div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Carry forward</button>
      </div>
    </form>`;
}

function modalAddClient(){
  return `
    <div class="modal-title">Add new client</div>
    <form data-form="add-client">
      <div class="field"><label>Client name</label><input name="name" placeholder="e.g. Ajaybhai Mudra" required autofocus></div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Add client</button>
      </div>
    </form>`;
}

function modalEditClient(m){
  const list = state.clients[state.currentYearId]||[];
  const client = list.find(c=>c.id===m.id);
  if(!client) return `
    <div class="modal-title">Client not found</div>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
    </div>`;
  return `
    <div class="modal-title">Edit client</div>
    <form data-form="edit-client" data-id="${client.id}">
      <div class="field"><label>Client name</label><input name="name" value="${esc(client.name)}" required autofocus></div>
      <div class="field-row">
        <div class="field"><label>Opening silver balance (g)</label><input name="openingSilver" type="number" step="any" value="${client.openingSilver||0}"></div>
        <div class="field"><label>Opening cash balance (\u20B9)</label><input name="openingCash" type="number" step="any" value="${client.openingCash||0}"></div>
      </div>
      <div class="helper-text">Positive silver means the client owes you silver; positive cash means the client owes you money. These are set automatically when carrying forward from a previous year, but can be adjusted manually here.</div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Save changes</button>
      </div>
    </form>`;
}

function modalConfirmDeleteClient(m){
  const list = state.clients[state.currentYearId]||[];
  const client = list.find(c=>c.id===m.id);
  const name = client ? client.name : 'this client';
  return `
    <div class="modal-title">Delete client?</div>
    <div style="color:var(--ink-dim);font-size:14px;line-height:1.6;margin-bottom:8px;">
      This will permanently delete <b style="color:var(--ink);">${esc(name)}</b> and all ledger entries for this client in the current year. This can't be undone.
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button type="button" class="btn btn-danger" data-action="confirm-delete-client" data-id="${m.id}">Delete client</button>
    </div>`;
}

function modalManageUsers(){
  return `
    <div class="modal-title">Manage users</div>
    <div style="font-size:13px;color:var(--ink-dim);line-height:1.6;margin-bottom:16px;">
      To add a new staff login, go to your <b style="color:var(--gold-deep);">Firebase Console \u2192 Authentication \u2192 Add user</b>, create their email + password there, then send them the app link. They'll get Staff access automatically the first time they log in.
    </div>
    ${state.usersListCache.map(u=>`
      <div class="user-list-row">
        <span>${esc(u.email)} <span class="badge-role">${u.role}</span></span>
        ${u.role==='Owner'? `<span style="color:var(--ink-faint);font-size:12px;">Owner</span>` : `
          <button class="btn btn-ghost btn-sm" data-action="set-user-role" data-id="${u.id}" data-role="Owner">Make Owner</button>
        `}
      </div>
    `).join('') || '<div style="color:var(--ink-dim);font-size:13px;">No users found.</div>'}
    <div class="helper-text" style="margin-top:16px;">To fully remove someone's access, delete their login from Firebase Console \u2192 Authentication as well.</div>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
    </div>`;
}

function modalEntryForm(m){
  const isEdit = m.type==='edit-entry';
  const l = currentLedger();
  const entry = isEdit ? l[m.tab].find(e=>e.id===m.id) : null;
  const titleMap = {silverSent:'Silver Sent entry', silverReceived:'Silver Received entry', moneyReceive:'Money Receive entry', expenses:'Expense entry'};

  let fields = '';
  if(m.tab==='silverSent'){
    fields = `
      <div class="field"><label>Date</label><input name="date" type="date" required value="${entry?entry.date:todayStr()}"></div>
      <div class="field-row">
        <div class="field"><label>Silver weight (g)</label><input name="weight" type="number" step="any" min="0" required value="${entry?entry.weight:''}"></div>
        <div class="field"><label>Purity / touch (%)</label><input name="purity" type="number" step="any" min="0" max="100" required value="${entry?entry.purity:''}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Pair</label><input name="pair" type="number" step="any" min="0" required value="${entry?entry.pair:''}"></div>
        <div class="field"><label>Pair price (\u20B9)</label><input name="pairPrice" type="number" step="any" min="0" required value="${entry?entry.pairPrice:''}"></div>
      </div>
      <div class="field"><label>Note (optional)</label><input name="note" value="${entry?esc(entry.note):''}"></div>
      <div class="helper-text">Final silver weight (weight \u00d7 purity) and amount (pair \u00d7 pair price) are calculated automatically on save.</div>
    `;
  } else if(m.tab==='silverReceived'){
    fields = `
      <div class="field"><label>Date</label><input name="date" type="date" required value="${entry?entry.date:todayStr()}"></div>
      <div class="field-row">
        <div class="field"><label>Silver weight (g)</label><input name="weight" type="number" step="any" min="0" required value="${entry?entry.weight:''}"></div>
        <div class="field"><label>Purity / touch (%)</label><input name="purity" type="number" step="any" min="0" max="100" required value="${entry?entry.purity:''}"></div>
      </div>
      <div class="field"><label>Note (optional)</label><input name="note" value="${entry?esc(entry.note):''}" placeholder="Bill no., LR no., etc."></div>
      <div class="helper-text">Final silver weight (weight \u00d7 purity) is calculated automatically on save.</div>
    `;
  } else {
    fields = `
      <div class="field"><label>Date</label><input name="date" type="date" required value="${entry?entry.date:todayStr()}"></div>
      <div class="field"><label>Amount (\u20B9)</label><input name="amount" type="number" step="any" min="0" required value="${entry?entry.amount:''}"></div>
      <div class="field"><label>Note</label><input name="note" value="${entry?esc(entry.note):''}"></div>
    `;
  }

  return `
    <div class="modal-title">${isEdit? 'Edit':'Add'} ${titleMap[m.tab]}</div>
    <form data-form="entry-form" data-tab="${m.tab}" data-mode="${isEdit?'edit':'add'}" data-id="${isEdit?m.id:''}">
      ${fields}
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">${isEdit? 'Save changes':'Add entry'}</button>
      </div>
    </form>`;
}

function modalConfirmDeleteEntry(m){
  return `
    <div class="modal-title">Delete entry?</div>
    <div style="color:var(--ink-dim);font-size:14px;margin-bottom:8px;">This will permanently remove this entry from the ledger. This can't be undone.</div>
    <div class="modal-actions">
      <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button type="button" class="btn btn-danger" data-action="confirm-delete-entry" data-tab="${m.tab}" data-id="${m.id}">Delete entry</button>
    </div>`;
}

function modalPdfExport(){
  return `
    <div class="modal-title">Export client report</div>
    <div class="helper-text">Choose the report and optional transaction date range to include in the PDF.</div>
    <form data-form="pdf-export">
      <div class="field">
        <label>Report</label>
        <select name="report" required>
          <option value="all">Complete client statement</option>
          <option value="silverSent">Silver Sent</option>
          <option value="silverReceived">Silver Received</option>
          <option value="moneyReceive">Money Received</option>
          <option value="expenses">Expenses</option>
        </select>
      </div>
      <div class="field-row">
        <div class="field"><label>From date</label><div class="date-picker-control"><input type="date" name="fromDate" aria-label="From date"><button type="button" class="date-picker-button" data-action="show-date-picker" data-target="fromDate" aria-label="Choose From Date" title="Choose date">&#128197;</button></div></div>
        <div class="field"><label>To date</label><div class="date-picker-control"><input type="date" name="toDate" aria-label="To date"><button type="button" class="date-picker-button" data-action="show-date-picker" data-target="toDate" aria-label="Choose To Date" title="Choose date">&#128197;</button></div></div>   
        </div>
      <div class="helper-text">Leave either date blank to include all entries before or after the other date.</div>
      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button type="submit" class="btn btn-primary">Generate PDF</button>
      </div>
    </form>`;
}

function modalReports(){
  const y = currentYear();
  const list = state.clients[state.currentYearId]||[];
  const rows = list.map(c=>({name:c.name, silver:netSilverBalance(c), cash:netCashBalance(c), expenses:calcExpenses(c)}));
  const sumSentFinal = list.reduce((a,c)=>a+calcSilverSentFinal(c),0);
  const sumRecvFinal = list.reduce((a,c)=>a+calcSilverReceivedFinal(c),0);
  const sumExpenses = list.reduce((a,c)=>a+calcExpenses(c),0);
  const sumMoney = list.reduce((a,c)=>a+calcMoneyReceived(c),0);

  const bySilver = [...rows].sort((a,b)=>b.silver-a.silver);
  const byCash = [...rows].sort((a,b)=>b.cash-a.cash);
  const byExpense = [...rows].sort((a,b)=>b.expenses-a.expenses);

  return `
    <div class="modal-title">Reports \u00b7 ${y?y.year:''}</div>
    <div style="max-height:60vh;overflow-y:auto;padding-right:4px;">
      <div class="panel-title" style="font-size:14px;">Year summary</div>
      <div style="font-size:13px;color:var(--ink-dim);line-height:1.9;margin-bottom:18px;">
        Clients: <b style="color:var(--ink);">${list.length}</b><br>
        Total silver sent (purified): <b style="color:var(--ink);">${fmtG(sumSentFinal)}</b><br>
        Total silver received (purified): <b style="color:var(--ink);">${fmtG(sumRecvFinal)}</b><br>
        Total money received: <b style="color:var(--ink);">${fmtINR(sumMoney)}</b><br>
        Total expenses: <b style="color:var(--ink);">${fmtINR(sumExpenses)}</b>
      </div>
      <div class="panel-title" style="font-size:14px;">Silver balance report</div>
      ${bySilver.map(r=>`<div class="tx-row"><span>${esc(r.name)}</span><span class="tx-amt num">${r.silver>=0?'+':''}${fmtG(r.silver)}</span></div>`).join('') || '<div style="color:var(--ink-dim);font-size:13px;">No data.</div>'}
      <div class="divider"></div>
      <div class="panel-title" style="font-size:14px;">Cash balance report</div>
      ${byCash.map(r=>`<div class="tx-row"><span>${esc(r.name)}</span><span class="tx-amt num" style="color:${r.cash>=0?'var(--green)':'var(--red)'}">${fmtINR(r.cash)}</span></div>`).join('') || '<div style="color:var(--ink-dim);font-size:13px;">No data.</div>'}
      <div class="divider"></div>
      <div class="panel-title" style="font-size:14px;">Expense report</div>
      ${byExpense.map(r=>`<div class="tx-row"><span>${esc(r.name)}</span><span class="tx-amt num">${fmtINR(r.expenses)}</span></div>`).join('') || '<div style="color:var(--ink-dim);font-size:13px;">No data.</div>'}
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
    </div>`;
}

function todayStr(){ return new Date().toISOString().slice(0,10); }
