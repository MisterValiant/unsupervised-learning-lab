/* Keep the audio document alive while the learning document changes. */
(() => {
 if (window.parent !== window || !/^https?:$/.test(location.protocol)) return;
 const page = location.pathname.split('/').pop() || 'index.html';
 const allowed = ['index.html','week1.html','week2.html','week2-original.html','week3.html','week4.html','week5.html','week6.html','week7.html','week8.html','week9.html','week10.html','week11.html','week12.html'];
 if (!allowed.includes(page)) return;
 location.replace(new URL('radio-shell.html#' + encodeURIComponent(page + location.search + location.hash), location.href));
})();
