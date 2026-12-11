/* ============================= EVENT HANDLING ============================= */
const rootEl = document.getElementById('root');

/* Opens a context menu (Edit/Delete for a client card, or Carry forward
   balances for a year card) at the given viewport coordinates, clamping so
   it never renders off-screen. */
function openCardMenu(kind, id, x, y){
  const menuW = 190, menuH = 100;
  const clampedX = Math.min(Math.max(10, x), window.innerWidth - menuW - 10);
  const clampedY = Math.min(Math.max(10, y), window.innerHeight - menuH - 10);
  state.cardMenu = {kind, id, x:clampedX, y:clampedY};
  render();
}

/* Right-click (desktop) or long-press (most mobile browsers fire
   'contextmenu' on long-press) opens the same context menu. */
rootEl.addEventListener('contextmenu', (e)=>{
  const clientCard = e.target.closest('.client-card');
  if(clientCard){
    if(yearClosed()) return;
    e.preventDefault();
    openCardMenu('client', clientCard.dataset.id, e.clientX, e.clientY);
    return;
  }
  const yearCard = e.target.closest('.year-card');
  if(yearCard){
    e.preventDefault();
    openCardMenu('year', yearCard.dataset.id, e.clientX, e.clientY);
  }
});

const CARD_MENU_ACTIONS = ['open-card-menu','close-card-menu','card-menu-edit','card-menu-delete','year-menu-carry-forward'];

rootEl.addEventListener('click', async (e)=>{
  const overlay = e.target.closest('[data-action="overlay-close"]');
  if(overlay && e.target===overlay){ state.modal=null; render(); return; }

  const t = e.target.closest('[data-action]');
  if(!t) return;
  const action = t.dataset.action;
  const id = t.dataset.id;

  if(state.cardMenu && !CARD_MENU_ACTIONS.includes(action)){ state.cardMenu = null; }

  switch(action){
    case 'open-card-menu': {
      const rect = t.getBoundingClientRect();
      openCardMenu(t.dataset.kind || 'client', id, rect.right - 190, rect.bottom + 6);
      break;
    }

    case 'close-card-menu':
      state.cardMenu = null; render(); break;

    case 'year-menu-carry-forward': {
      state.cardMenu = null;
      const y = state.years.find(yy=>yy.id===id);
      if(y && y.status!=='Closed'){
        state.modal = {type:'carry-forward', targetYearId:id};
      }
      render(); break;
    }

    case 'card-menu-edit':
      state.cardMenu = null;
      if(yearClosed()) return;
      state.modal={type:'edit-client', id}; render(); break;

    case 'card-menu-delete':
      state.cardMenu = null;
      if(yearClosed()) return;
      state.modal={type:'delete-client', id}; render(); break;

    case 'toggle-theme-menu':
      state.themeMenuOpen = !state.themeMenuOpen; render(); break;

    case 'close-theme-menu':
      state.themeMenuOpen = false; render(); break;

    case 'select-theme':
      applyTheme(t.dataset.theme); state.themeMenuOpen = false; render(); break;

    case 'goto-years':
      detachClients();
      state.screen='years'; state.currentYearId=null; state.currentClientId=null; render(); break;

    case 'goto-clients':
      state.currentYearId = id || state.currentYearId;
      state.currentClientId = null;
      attachClientsListener(state.currentYearId);
      state.screen='clients'; render(); break;

    case 'goto-profits':
      state.currentClientId = null;
      state.screen='profits'; render(); break;

    case 'goto-client':
      state.currentClientId = id;
      state.clientTab='dashboard';
      state.screen='client'; render(); break;

    case 'set-tab':
      state.clientTab = t.dataset.tab; render(); break;

    case 'logout':
      try{ await auth.signOut(); }catch(e){ console.error(e); }
      break;

    case 'open-add-year':
      state.modal={type:'add-year'}; render(); break;

    case 'open-add-client':
      if(yearClosed()) return;
      state.modal={type:'add-client'}; render(); break;

    case 'open-edit-client':
      if(yearClosed()) return;
      state.modal={type:'edit-client', id}; render(); break;

    case 'open-delete-client':
      if(yearClosed()) return;
      state.modal={type:'delete-client', id}; render(); break;

    case 'confirm-delete-client': {
      if(yearClosed()) return;
      try{
        await db.collection('years').doc(state.currentYearId).collection('clients').doc(id).delete();
        if(state.currentClientId===id) state.currentClientId=null;
      }catch(e){ alert('Could not delete client: '+e.message); }
      state.modal=null; render(); break;
    }

    case 'open-manage-users': {
      try{
        const snap = await db.collection('users').get();
        state.usersListCache = snap.docs.map(d=>({id:d.id, ...d.data()}));
      }catch(e){ state.usersListCache=[]; }
      state.modal={type:'manage-users'}; render(); break;
    }

    case 'set-user-role': {
      try{ await db.collection('users').doc(id).update({role:t.dataset.role}); }catch(e){ alert(e.message); }
      const snap = await db.collection('users').get();
      state.usersListCache = snap.docs.map(d=>({id:d.id, ...d.data()}));
      render(); break;
    }

    case 'open-reports':
      state.modal={type:'reports'}; render(); break;

    case 'open-pdf-export':
      state.modal={type:'pdf-export'}; render(); break;

    case 'show-date-picker': {
      const input = document.querySelector(`input[name="${t.dataset.target}"]`);
      if(input){
        // Chromium/Edge open their native calendar with showPicker; focus is
        // the compatible fallback for browsers that do not implement it.
        if(typeof input.showPicker === 'function') input.showPicker();
        else input.focus();
      }
      break;
    }

    case 'toggle-year-status': {
      const y = state.years.find(yy=>yy.id===id);
      if(y){
        try{ await db.collection('years').doc(id).update({status: y.status==='Closed'?'Active':'Closed'}); }
        catch(e){ alert('Could not update year: '+e.message); }
      }
      break;
    }

    case 'open-add-entry':
      if(yearClosed()) return;
      state.modal={type:'add-entry', tab:t.dataset.tab}; render(); break;

    case 'open-edit-entry':
      if(yearClosed()) return;
      state.modal={type:'edit-entry', tab:t.dataset.tab, id:t.dataset.id}; render(); break;

    case 'open-delete-entry':
      if(yearClosed()) return;
      state.modal={type:'delete-entry', tab:t.dataset.tab, id:t.dataset.id}; render(); break;

    case 'confirm-delete-entry': {
      const l = currentLedger();
      const newArr = l[t.dataset.tab].filter(en=>en.id!==t.dataset.id);
      try{
        state.pendingClientSave = true;
        await saveLedgerField(t.dataset.tab, newArr);
        const client = currentClient();
        if(client){ client[t.dataset.tab] = newArr; }
      }
      catch(e){
        state.pendingClientSave = false;
        alert('Could not delete entry: '+e.message);
      }
      state.modal=null; render(); break;
    }

    case 'close-modal':
      state.modal=null; render(); break;

  }
});

rootEl.addEventListener('input', (e)=>{
  const bind = e.target.dataset && e.target.dataset.bind;
  if(bind==='client-search'){
    const cursor = e.target.selectionStart;
    state.clientSearch = e.target.value;
    render();
    const newInput = document.querySelector('[data-bind="client-search"]');
    if(newInput){ newInput.focus(); newInput.setSelectionRange(cursor,cursor); }
  }
});

rootEl.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const form = e.target.closest('form[data-form]');
  if(!form) return;
  const name = form.dataset.form;
  const fd = new FormData(form);
  const data = Object.fromEntries(fd.entries());

  if(name==='pdf-export'){
    if(data.fromDate && data.toDate && data.fromDate > data.toDate){
      alert('The From Date must be before the To Date.');
      return;
    }
    const submitButton = form.querySelector('button[type="submit"]');
    try{
      if(submitButton){ submitButton.disabled=true; submitButton.textContent='Preparing PDF…'; }
      await generateClientPdf(data);
      state.modal=null;
      render();
    }catch(err){
      console.error(err);
      alert('Could not generate the PDF. Please check your connection and try again.');
      if(submitButton){ submitButton.disabled=false; submitButton.textContent='Generate PDF'; }
    }
    return;
  }

  if(name==='create-owner'){
    if(data.password !== data.confirm){ state.authError='Passwords do not match.'; render(); return; }
    try{
      await auth.createUserWithEmailAndPassword(data.email.trim(), data.password);
      state.authError='';
    }catch(e){ state.authError = friendlyAuthError(e); render(); }
    return;
  }

  if(name==='login'){
    try{
      await auth.signInWithEmailAndPassword(data.email.trim(), data.password);
      state.authError='';
    }catch(e){ state.authError = friendlyAuthError(e); render(); }
    return;
  }

  if(name==='add-year'){
    const yearNum = parseInt(data.year,10);
    if(state.years.some(y=>y.year===yearNum)){ state.modal=null; render(); return; }
    try{
      const yearRef = await db.collection('years').add({
        year:yearNum, status:'Active', opening: data.opening? parseFloat(data.opening):0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      if(data.carryForward==='on' && data.sourceYearId){
        try{ await carryForwardClients(data.sourceYearId, yearRef.id); }
        catch(e){ alert('Year was created, but carrying forward client balances failed: '+e.message); }
      }
    }catch(e){ alert('Could not add year: '+e.message); }
    state.modal=null; render(); return;
  }

  if(name==='carry-forward'){
    const targetYearId = form.dataset.targetYearId;
    const sourceYearId = data.sourceYearId;
    if(!targetYearId || !sourceYearId){ state.modal=null; render(); return; }
    try{
      await carryForwardClients(sourceYearId, targetYearId);
    }catch(e){ alert('Could not carry forward balances: '+e.message); }
    state.modal=null; render(); return;
  }

  if(name==='add-client'){
    const yid = state.currentYearId;
    try{
      state.pendingClientSave = true;
      const clientRef = await db.collection('years').doc(yid).collection('clients').add({
        name:data.name.trim(), silverSent:[], silverReceived:[], moneyReceive:[], expenses:[],
        openingSilver:0, openingCash:0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      const newClient = {
        id: clientRef.id,
        name: data.name.trim(),
        silverSent: [], silverReceived: [], moneyReceive: [], expenses: [],
        openingSilver: 0, openingCash: 0
      };
      if(!state.clients[yid]) state.clients[yid] = [];
      state.clients[yid].push(newClient);
    }catch(e){
      state.pendingClientSave = false;
      alert('Could not add client: '+e.message);
    }
    state.modal=null; render(); return;
  }

  if(name==='edit-client'){
    const yid = state.currentYearId;
    const clientId = form.dataset.id;
    const clientName = (data.name||'').trim();
    if(!clientName) return;
    const openingSilver = parseFloat(data.openingSilver)||0;
    const openingCash = parseFloat(data.openingCash)||0;
    try{
      await db.collection('years').doc(yid).collection('clients').doc(clientId).update({
        name: clientName,
        openingSilver, openingCash,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }catch(e){ alert('Could not update client: '+e.message); }
    state.modal=null; render(); return;
  }

  if(name==='entry-form'){
    const tab = form.dataset.tab;
    const mode = form.dataset.mode;
    const l = currentLedger();
    let entry;
    if(tab==='silverSent'){
      const weight=parseFloat(data.weight)||0, purity=parseFloat(data.purity)||0, pair=parseFloat(data.pair)||0, pairPrice=parseFloat(data.pairPrice)||0;
      entry = {date:data.date, weight, purity, finalWeight: weight*purity/100, pair, pairPrice, amount: pair*pairPrice, note:(data.note||'').trim()};
    } else if(tab==='silverReceived'){
      const weight=parseFloat(data.weight)||0, purity=parseFloat(data.purity)||0;
      entry = {date:data.date, weight, purity, finalWeight: weight*purity/100, note:(data.note||'').trim()};
    } else {
      entry = {date:data.date, amount: parseFloat(data.amount)||0, note:(data.note||'').trim()};
    }
    let arr = [...l[tab]];
    if(mode==='edit'){
      const idx = arr.findIndex(e=>e.id===form.dataset.id);
      if(idx>-1) arr[idx] = {...entry, id:form.dataset.id};
    } else {
      entry.id = genId();
      arr.push(entry);
    }
    try{
      state.pendingClientSave = true;
      await saveLedgerField(tab, arr);
      const client = currentClient();
      if(client){ client[tab] = arr; }
    }
    catch(e){
      state.pendingClientSave = false;
      alert('Could not save entry: '+e.message);
    }
    state.modal=null; render(); return;
  }
});

/* ============================= INIT ============================= */
document.documentElement.setAttribute('data-theme', state.theme);
render();
init();
