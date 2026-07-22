/* ============================= STATE ============================= */
let state = {
  screen:'loading',
  theme:getInitialTheme(),
  themeMenuOpen:false,
  firstSetupNeeded:false,
  currentUser:null,       // {uid, username, role}
  authError:'',
  years:[],
  currentYearId:null,
  clients:{},             // yearId -> [{id,name,silverSent,silverReceived,moneyReceive,expenses}]
  currentClientId:null,
  clientTab:'dashboard',
  clientSearch:'',
  modal:null,
  cardMenu:null,          // {kind:'client'|'year', id, x, y} — open context menu for a client or year card
  pendingClientSave:false,
  unsubYears:null,
  unsubClients:null,
  usersListCache:[],
};

function genId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function emptyLedger(){ return {silverSent:[],silverReceived:[],moneyReceive:[],expenses:[],openingSilver:0,openingCash:0}; }
function currentYear(){ return state.years.find(y=>y.id===state.currentYearId); }
function currentClient(){ return (state.clients[state.currentYearId]||[]).find(c=>c.id===state.currentClientId); }
function currentLedger(){
  const c = currentClient();
  return c ? {silverSent:c.silverSent||[], silverReceived:c.silverReceived||[], moneyReceive:c.moneyReceive||[], expenses:c.expenses||[], openingSilver:c.openingSilver||0, openingCash:c.openingCash||0} : emptyLedger();
}
function isOwner(){ return state.currentUser && state.currentUser.role==='Owner'; }
function yearClosed(){ const y=currentYear(); return y && y.status==='Closed'; }