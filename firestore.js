/* ============================= FIRESTORE WIRING ============================= */
function attachYearsListener(){
  detachYears();
  state.unsubYears = db.collection('years').orderBy('year','desc').onSnapshot(snap=>{
    state.years = snap.docs.map(d=>({id:d.id, ...d.data()}));
    render();
  }, err=>{ console.error('years listener error', err); });
}
function detachYears(){ if(state.unsubYears){ state.unsubYears(); state.unsubYears=null; } }

function attachClientsListener(yearId){
  detachClients();
  state.unsubClients = db.collection('years').doc(yearId).collection('clients').onSnapshot(snap=>{
    if(state.pendingClientSave && snap.metadata.hasPendingWrites){
      return;
    }
    state.clients[yearId] = snap.docs.map(d=>{
      const v = d.data();
      return {id:d.id, name:v.name||'', silverSent:v.silverSent||[], silverReceived:v.silverReceived||[], moneyReceive:v.moneyReceive||[], expenses:v.expenses||[], openingSilver:v.openingSilver||0, openingCash:v.openingCash||0};
    });
    if(state.pendingClientSave && !snap.metadata.hasPendingWrites){
      state.pendingClientSave = false;
    }
    render();
  }, err=>{ console.error('clients listener error', err); });
}
function detachClients(){ if(state.unsubClients){ state.unsubClients(); state.unsubClients=null; } }
function detachAllListeners(){ detachYears(); detachClients(); }

async function saveLedgerField(tab, arr){
  await db.collection('years').doc(state.currentYearId).collection('clients').doc(state.currentClientId).update({[tab]: arr});
}

/* ============================= YEAR-END BALANCE CARRY FORWARD =============================
   Copies every client from `sourceYearId` into `newYearId`, keeping the same client
   document id (so a client's identity/history stays linked across years) but resetting
   that year's transaction ledgers to empty. Each client's closing Net Silver Balance and
   Net Cash Balance from the source year become that client's Opening Silver/Cash Balance
   in the new year. The source year's own records are never modified. */
async function carryForwardClients(sourceYearId, newYearId){
  const snap = await db.collection('years').doc(sourceYearId).collection('clients').get();
  if(snap.empty) return;
  const newColl = db.collection('years').doc(newYearId).collection('clients');
  const batch = db.batch();
  snap.docs.forEach(d=>{
    const v = d.data();
    const ledger = {
      silverSent:v.silverSent||[], silverReceived:v.silverReceived||[],
      moneyReceive:v.moneyReceive||[], expenses:v.expenses||[],
      openingSilver:v.openingSilver||0, openingCash:v.openingCash||0
    };
    batch.set(newColl.doc(d.id), {
      name: v.name||'',
      silverSent:[], silverReceived:[], moneyReceive:[], expenses:[],
      openingSilver: netSilverBalance(ledger),
      openingCash: netCashBalance(ledger),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  });
  await batch.commit();
}

/* ============================= AUTH FLOW ============================= */
async function init(){
  if(CONFIG_NOT_SET){ state.screen='config-missing'; render(); return; }
  try{
    const setupDoc = await db.collection('meta').doc('setup').get();
    state.firstSetupNeeded = !setupDoc.exists;
  }catch(e){
    console.error(e);
  }
  auth.onAuthStateChanged(onAuthChange);
}

async function onAuthChange(user){
  if(user){
    try{
      const udoc = await db.collection('users').doc(user.uid).get();
      if(udoc.exists){
        state.currentUser = {uid:user.uid, username:udoc.data().email||user.email, role:udoc.data().role};
      } else {
        const setupSnap = await db.collection('meta').doc('setup').get();
        let role = 'Staff';
        if(!setupSnap.exists){
          role = 'Owner';
          await db.collection('meta').doc('setup').set({done:true, ownerUid:user.uid, createdAt:firebase.firestore.FieldValue.serverTimestamp()});
        }
        await db.collection('users').doc(user.uid).set({email:user.email, role, createdAt:firebase.firestore.FieldValue.serverTimestamp()});
        state.currentUser = {uid:user.uid, username:user.email, role};
      }
      state.firstSetupNeeded = false;
      state.authError='';
      attachYearsListener();
      state.screen='years';
    }catch(e){
      console.error(e);
      state.authError = 'Could not load your account. Check your internet connection and try again.';
      state.currentUser=null;
      state.screen='login';
    }
  } else {
    detachAllListeners();
    state.currentUser=null;
    state.currentYearId=null;
    state.currentClientId=null;
    state.screen='login';
  }
  render();
}