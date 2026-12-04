// Padrão visual compartilhado pelos relatórios e pelo índice do histórico.
// Paleta: primária #78578F · escura #382C3F · clara #A98DBB · fundo #D7CFDD
const PALETTE = { primary: '#78578F', dark: '#382C3F', light: '#A98DBB', background: '#D7CFDD' };

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
  + '<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">';

const BASE_CSS = `
:root{color-scheme:light dark;
--primary:${PALETTE.primary};--dark:${PALETTE.dark};--light:${PALETTE.light};--fundo:${PALETTE.background};
--bg:light-dark(#f6f3f8,#1d1621);--ink:light-dark(${PALETTE.dark},#eee8f2);--mute:light-dark(#62566b,#bcaec6);
--rule:light-dark(${PALETTE.background},#3a2f41);--panel:light-dark(#ebe5ef,#281f2d);--code:light-dark(#ffffff,#18121b);
--accent:light-dark(${PALETTE.primary},${PALETTE.light});
--hd:${PALETTE.dark};--hdink:#ffffff;--hdmute:${PALETTE.background};--hdrule:#54465c;--board:#2b2131}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{font-family:"Inter Tight",Inter,system-ui,sans-serif;letter-spacing:-.02em;line-height:1.08;margin:0}
h1{font-size:clamp(30px,4.4vw,48px);font-weight:700;text-wrap:balance;max-width:24ch}
h2{font-size:clamp(24px,3vw,32px);font-weight:700;margin-bottom:16px;text-wrap:balance}
h3{font-size:18px;font-weight:600}
code,pre{font-family:"JetBrains Mono",ui-monospace,monospace}
code{overflow-wrap:anywhere;font-size:.9em}
a{color:var(--accent)}
.band{padding-block:clamp(28px,4vw,56px);padding-left:max(5vw,16px);padding-right:max(5vw,16px)}
.wrap{max-width:1240px;margin:0 auto}
.hd{background:var(--hd);color:var(--hdink);border-bottom:6px solid var(--primary)}
.hd a{color:var(--hdmute)}
.meta{color:var(--hdmute);font-size:14px;margin:0 0 14px}
.lede{color:var(--hdmute);max-width:62ch;margin:14px 0 0;font-size:17px}
.figs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--hdrule)}
.figs div{padding:12px 12px 0 0;border-right:1px solid var(--hdrule)}
.figs div:nth-child(3n){border-right:0}
.figs div:nth-child(n+4){border-top:1px solid var(--hdrule);margin-top:12px}
.figs b{display:block;font:700 clamp(26px,3.4vw,40px)/1 "Inter Tight",Inter,sans-serif;white-space:nowrap}
.figs span{font-size:13px;color:var(--hdmute)}
.figs .hl b{color:var(--light)}
.scroll{overflow-x:auto}
.badge{font-size:13px;font-weight:600;padding:3px 10px;border-radius:99px;white-space:nowrap;display:inline-block}
.b-pass{background:var(--fundo);color:var(--dark)}
.b-warn{background:var(--fundo);color:var(--dark);box-shadow:inset 0 -3px 0 var(--primary)}
.b-fail{background:var(--primary);color:#fff}
.b-skip{border:1.5px dashed var(--light);color:var(--accent)}
.legend{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:14px;font-size:13px;color:var(--hdmute)}
.legend i{display:inline-block;width:18px;height:14px;border-radius:3px;vertical-align:-2px;margin-right:6px}
.l-pass{background:var(--fundo)}.l-warn{background:var(--fundo);box-shadow:inset 0 -4px 0 var(--primary)}.l-fail{background:var(--primary)}.l-skip{border:2px dashed var(--light)}.l-none{border:1px dashed #6b5a75}
.nav{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--rule)}
.nav .wrap{display:flex;gap:4px;overflow-x:auto;padding:0 max(5vw,16px)}
.nav a{flex:none;padding:14px 12px;text-decoration:none;font-weight:500;font-size:15px;color:var(--mute)}
.nav a:hover{color:var(--ink)}
footer{color:var(--mute);font-size:14px;border-top:1px solid var(--rule)}
@media(max-width:900px){.nav{position:static}}
@media(max-width:600px){.figs b{font-size:26px}}
`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const fmtDate = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const fmtTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

module.exports = { PALETTE, FONTS, BASE_CSS, esc, pad, MONTHS, fmtDate, fmtTime };
