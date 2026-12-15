// Before the project index existed, the tutorial occupied this URL.
(() => {
  const steps = new Set(['#setup', '#camera', '#controls', '#grasp', '#challenge', '#help']);
  function followOldBookmark() {
    if (steps.has(location.hash)) location.replace('webcam-grasp.html' + location.search + location.hash);
  }
  window.addEventListener('hashchange', followOldBookmark);
  followOldBookmark();
})();
