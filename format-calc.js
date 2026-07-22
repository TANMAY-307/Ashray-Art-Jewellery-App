/* ============================= FORMATTERS ============================= */
function fmtINR(n){
  n = Number(n)||0;
  const neg = n<0;
  const s = Math.abs(n).toLocaleString('en-IN',{maximumFractionDigits:2,minimumFractionDigits:0});
  return (neg?'-':'')+'\u20B9'+s;
}
function fmtG(n){ n=Number(n)||0; return n.toLocaleString('en-IN',{maximumFractionDigits:3})+' g'; }
function fmtDate(d){
  if(!d) return '\u2014';
  const dt = new Date(d+'T00:00:00');
  if(isNaN(dt)) return d;
  return dt.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
}
function esc(s){ return (s==null?'':String(s)).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function friendlyAuthError(e){
  const code = e && e.code || '';
  const map = {
    'auth/invalid-email':'That email address looks invalid.',
    'auth/user-not-found':'No account found with that email.',
    'auth/wrong-password':'Incorrect password.',
    'auth/invalid-credential':'Incorrect email or password.',
    'auth/email-already-in-use':'An account with that email already exists.',
    'auth/weak-password':'Password should be at least 6 characters.',
    'auth/network-request-failed':'Network error \u2014 check your internet connection.',
  };
  return map[code] || (e && e.message) || 'Something went wrong. Please try again.';
}

/* ============================= CALCULATIONS ============================= */
function calcSilverSent(l){ return l.silverSent.reduce((a,e)=>a+e.weight,0); }
function calcSilverSentFinal(l){ return l.silverSent.reduce((a,e)=>a+e.finalWeight,0); }
function calcSilverReceived(l){ return l.silverReceived.reduce((a,e)=>a+e.weight,0); }
function calcSilverReceivedFinal(l){ return l.silverReceived.reduce((a,e)=>a+e.finalWeight,0); }
function calcAmountFromSent(l){ return l.silverSent.reduce((a,e)=>a+e.amount,0); }
function calcMoneyReceived(l){ return l.moneyReceive.reduce((a,e)=>a+e.amount,0); }
function calcExpenses(l){ return l.expenses.reduce((a,e)=>a+e.amount,0); }
function netSilverBalance(l){ return (l.openingSilver||0) + calcSilverSentFinal(l) - calcSilverReceivedFinal(l); }
function netCashBalance(l){ return (l.openingCash||0) + calcAmountFromSent(l) + calcExpenses(l) - calcMoneyReceived(l); }

function allTransactions(l){
  const list = [];
  l.silverSent.forEach(e=>list.push({type:'sent',date:e.date,label:'Silver Sent',amount:e.amount, sub:fmtG(e.finalWeight)}));
  l.silverReceived.forEach(e=>list.push({type:'received',date:e.date,label:'Silver Received',amount:null, sub:fmtG(e.finalWeight)}));
  l.moneyReceive.forEach(e=>list.push({type:'money',date:e.date,label:'Money Received',amount:e.amount, sub:e.note||''}));
  l.expenses.forEach(e=>list.push({type:'expense',date:e.date,label:'Expense',amount:e.amount, sub:e.note||''}));
  return list.sort((a,b)=> (b.date||'').localeCompare(a.date||''));
}

function monthlyAgg(l, year){
  const sent = new Array(12).fill(0), recv = new Array(12).fill(0);
  l.silverSent.forEach(e=>{ if(!e.date) return; const d=new Date(e.date+'T00:00:00'); if(d.getFullYear()===Number(year)) sent[d.getMonth()] += e.finalWeight; });
  l.silverReceived.forEach(e=>{ if(!e.date) return; const d=new Date(e.date+'T00:00:00'); if(d.getFullYear()===Number(year)) recv[d.getMonth()] += e.finalWeight; });
  return {sent,recv};
}