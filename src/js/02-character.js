/* ---- character (appearance + who you romance) ---- */
const SKINS = ['#f6d3b0', '#e0b48c', '#d9a066', '#b9794a', '#8a5530', '#5a3520'];
const HAIRS = ['#1b1010', '#4a2a14', '#8a5a2c', '#d9b24a', '#b03a2e', '#9a9a9a'];
let CH = {name: '', g: 'm', sk: 2, hc: 0};
try {
  const j = JSON.parse(localStorage.getItem('gta_char') || 'null');
  if (j && typeof j === 'object') {
    CH.name = String(j.name || '').slice(0, 14);
    CH.g = j.g === 'f' ? 'f' : 'm';
    CH.sk = Math.max(0, Math.min(5, j.sk | 0));
    CH.hc = Math.max(0, Math.min(5, j.hc | 0));
  }
} catch (e) {}
const FEM = () => CH.g === 'f';
