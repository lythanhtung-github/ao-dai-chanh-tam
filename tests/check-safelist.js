const fs = require('fs');
const css = fs.readFileSync('css/tailwind.css', 'utf8').replace(/\\/g, '');
['h-[42px]', 'rounded-[8px]', 'px-[18px]', 'whitespace-nowrap'].forEach(c => {
  const ok =
    css.includes('.' + c + '{') ||
    css.includes('.' + c + ':') ||
    css.includes('.' + c + ',') ||
    css.includes('.' + c + '>');
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + c);
});
