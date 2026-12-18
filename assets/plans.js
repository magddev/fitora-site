// The price list from the admin dashboard (public.public_plans): the cards in
// #plans and the plan choices in the form. The HTML has the prices written in
// too, so the page still shows them when this can't load.
(function () {
  var cfg = window.FITORA || {};
  var grid = document.querySelector('#plans .grid');
  if (!grid || !cfg.url || !cfg.key) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pounds(p) { return Math.round(p / 100).toLocaleString('en-US'); }
  function size(mb) { return mb >= 1024 ? (Math.round(mb / 102.4) / 10) + ' جيجا' : mb + ' ميجا'; }

  function features(p) {
    var f = [];
    f.push(p.cloud_enabled ? 'مزامنة بين الموبايل والكمبيوتر' : 'أوفلاين بالكامل على جهازك');
    f.push(p.max_branches <= 1 ? 'فرع واحد' : (p.max_branches + ' فروع'));
    if (p.max_warehouses > 0) f.push(p.max_warehouses === 1 ? 'مخزن' : p.max_warehouses + ' مخازن');
    f.push('لحد ' + p.max_users + ' موظفين');
    if (p.cloud_enabled && p.storage_mb) f.push(size(p.storage_mb) + ' على السحابة');
    if (p.online_enabled) f.push('الطلبات الأونلاين');
    return f;
  }

  function render(plans) {
    if (!plans || !plans.length) return;
    grid.innerHTML = plans.map(function (p) {
      var yearly = p.yearly_price > 0
        ? '<div class="yearly">أو ' + pounds(p.yearly_price) + ' ج في السنة</div>' : '';
      return '<div class="card' + (p.featured ? ' featured' : '') + '">' +
        (p.featured ? '<span class="tag">' + esc(p.tagline || 'الأكثر اختيارًا') + '</span>' : '') +
        '<h3>' + esc(p.name) + '</h3>' +
        (!p.featured && p.tagline ? '<p class="tagline">' + esc(p.tagline) + '</p>' : '') +
        '<div class="price">' + pounds(p.monthly_price) + ' <small>ج / شهر</small></div>' + yearly +
        '<ul>' + features(p).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<a class="btn ' + (p.featured ? 'primary' : 'outline') + ' plan-btn" href="#subscribe" data-name="' +
        esc(p.name) + '">اطلب الباقة</a></div>';
    }).join('');

    var select = document.querySelector('#sub-form select[name="plan"]');
    if (select) {
      select.innerHTML = '<option value="">مش عارف، ساعدني</option>' + plans.map(function (p) {
        var label = p.name + ' (' + pounds(p.monthly_price) + ' ج / شهر)';
        return '<option value="' + esc(label) + '" data-name="' + esc(p.name) + '">' + esc(label) + '</option>';
      }).join('');
    }
    grid.querySelectorAll('.plan-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!select) return;
        var opt = select.querySelector('option[data-name="' + CSS.escape(b.dataset.name) + '"]');
        if (opt) select.value = opt.value;
      });
    });
  }

  fetch(cfg.url + '/rest/v1/rpc/public_plans', {
    method: 'POST',
    headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
    body: '{}'
  }).then(function (r) { return r.ok ? r.json() : null; }).then(render).catch(function () {});
})();
