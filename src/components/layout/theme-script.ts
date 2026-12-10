/**
 * Corre antes da primeira pintura: aplica o tema (sem clarão branco de noite) e marca se a
 * pessoa já respondeu ao aviso de analítica (o aviso vem no HTML e fica escondido por CSS).
 */
export const THEME_KEY = "np-theme";

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'){document.documentElement.classList.add('dark');}var c=localStorage.getItem('np-analytics-consent');if(c==='granted'||c==='denied'){document.documentElement.setAttribute('data-consent','');}}catch(e){}if(/Android/i.test(navigator.userAgent)){document.documentElement.setAttribute('data-platform','android');}})();`;
