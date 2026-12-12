(function () {
  if (document.getElementById('demo-band')) return;
  var b = document.createElement('div'); b.id = 'demo-band'; b.setAttribute('role', 'note');
  b.style.cssText = 'position:sticky;top:0;z-index:9999;background:#13242e;color:#fff;font:600 13px/1.45 system-ui,sans-serif;padding:7px 12px;text-align:center';
  var root = location.pathname.indexOf('/admin/') > -1 ? '../' : '';
  b.innerHTML = 'Demo with fictional organisations. Nothing is sent or stored online. '
    + '<a style="color:#bfe3ee" href="' + root + 'admin/">Team control centre</a> · '
    + '<a style="color:#bfe3ee" href="' + root + 'index.html?t=sunrise-hospital">An organisation\'s report form</a> · '
    + '<a style="color:#bfe3ee" href="' + root + 'wall.html">Public impact wall</a> · '
    + '<a style="color:#bfe3ee" href="#" id="demo-reset">Reset demo</a>';
  document.body.insertBefore(b, document.body.firstChild);
  document.getElementById('demo-reset').addEventListener('click', function (e) { e.preventDefault(); try { localStorage.removeItem('hc_demo_v1'); } catch (x) {} location.reload(); });
})();
