try{var _t=localStorage.getItem("ledger-theme"),_p=localStorage.getItem("ledger-palette");
if(_t==="light"||_t==="dark")document.documentElement.setAttribute("data-theme",_t);
document.documentElement.setAttribute("data-palette",(_p&&/^[a-z-]+$/.test(_p))?_p:"violet-gold");
var _bm=(_t==="light"||_t==="dark")?_t:(_p?((window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"):"dark");
document.documentElement.setAttribute("data-boot-mode",_bm);document.documentElement.setAttribute("data-form",window.pharmacyZoom?"desktop":((window.innerWidth||0)>1100?"desktop":"mobile"))}catch(e){document.documentElement.setAttribute("data-palette","violet-gold");document.documentElement.setAttribute("data-boot-mode","dark")}
