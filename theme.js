/* ============================= THEMES ============================= */
const THEMES = [
  {id:'ivory', name:'Ivory Ledger', desc:'Warm cream & gold, classic bahi-khata look', swatch:'linear-gradient(135deg,#F8F5EF,#D9C9A3 55%,#A17E3E)'},
  {id:'emerald', name:'Emerald Royale', desc:'Royal emerald glass with warm metallic gold', swatch:'linear-gradient(135deg,#071713,#183629 55%,#C9A44D)'},
  ];

const THEME_STORAGE_KEY = 'ashray-theme';

/* Reads the last-saved theme from this browser, falling back to 'ivory'
   if nothing was saved yet (e.g. first visit). */
function getInitialTheme(){
  try{
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if(saved && THEMES.some(t=>t.id===saved)) return saved;
  }catch(e){ /* localStorage may be unavailable (private browsing etc.) — ignore */ }
  return 'ivory';
}

function applyTheme(id){
  state.theme = id;
  document.documentElement.setAttribute('data-theme', id);
  try{ localStorage.setItem(THEME_STORAGE_KEY, id); }catch(e){ /* ignore if storage blocked */ }
}