/** Aplica o tema antes da primeira pintura, para não haver clarão branco de noite. */
export const THEME_KEY = "np-theme";

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;
