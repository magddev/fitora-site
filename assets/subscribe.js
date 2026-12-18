// Subscription requests from the website go to the same inbox as the app's
// (public.request_subscription). assets/config.js is written by
// tool/publish_website.ps1 from config/supabase.json (publishable key only).
(function () {
  var cfg = window.FITORA || {};
  var form = document.getElementById('sub-form');
  if (!form) return;
  var msg = document.getElementById('sub-msg');
  var wa = document.getElementById('sub-wa');

  // Plan buttons preselect the plan.
  document.querySelectorAll('.plan-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var opt = form.querySelector('option[data-plan="' + b.dataset.plan + '"]');
      if (opt) form.plan.value = opt.value;
    });
  });

  function digits(s) { return (s || '').replace(/\D/g, ''); }
  function say(text, ok) { msg.textContent = text; msg.className = 'form-msg ' + (ok ? 'ok' : 'err'); }

  // A stable random id per browser, like the app's device number.
  function supportId() {
    var id = localStorage.getItem('fitora.support_id');
    if (!/^[0-9A-F]{8}$/.test(id || '')) {
      var a = new Uint8Array(4);
      crypto.getRandomValues(a);
      id = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').toUpperCase();
      localStorage.setItem('fitora.support_id', id);
    }
    return id;
  }

  function summary(f) {
    return ['طلب اشتراك في Fitora', 'الاسم: ' + f.name.value.trim(),
      f.shop.value.trim() && 'المحل: ' + f.shop.value.trim(), 'الموبايل: ' + f.phone.value.trim(),
      f.city.value.trim() && 'المدينة: ' + f.city.value.trim(), f.plan.value && 'الباقة: ' + f.plan.value,
      'عدد الفروع: ' + (f.branches.value || '1'), f.best_time.value && 'أنسب وقت: ' + f.best_time.value,
      f.notes.value.trim() && 'ملاحظات: ' + f.notes.value.trim()].filter(Boolean).join('\n');
  }

  if (cfg.whatsapp) {
    wa.hidden = false;
    wa.href = 'https://wa.me/' + cfg.whatsapp;
    form.addEventListener('input', function () {
      wa.href = 'https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(summary(form));
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form;
    if (f.name.value.trim().length < 2) return say('اكتب اسمك');
    if (digits(f.phone.value).length < 8) return say('اكتب رقم موبايل صحيح نكلمك عليه');
    if (f.whatsapp.value.trim() && digits(f.whatsapp.value).length < 8) return say('رقم الواتساب مش مظبوط');
    if (!cfg.url || !cfg.key) {
      return say(cfg.whatsapp ? 'ابعت طلبك على واتساب من الزرار اللي جنبه' : 'الطلب مش متاح دلوقتي، جرّب بعدين');
    }
    var details = {
      whatsapp: f.whatsapp.value.trim() || f.phone.value.trim(), email: f.email.value.trim(), city: f.city.value.trim(),
      plan: f.plan.value, branches: f.branches.value || '1', best_time: f.best_time.value, notes: f.notes.value.trim(),
      source: 'الموقع'
    };
    var button = f.querySelector('button[type=submit]');
    button.disabled = true;
    say('بيتبعت...', true);
    fetch(cfg.url + '/rest/v1/rpc/request_subscription', {
      method: 'POST',
      headers: { 'apikey': cfg.key, 'Authorization': 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_support_id: supportId(), p_name: f.name.value.trim(), p_phone: f.phone.value.trim(),
        p_shop_name: f.shop.value.trim(), p_details: details })
    }).then(function (r) {
      if (r.ok) {
        say('طلبك وصل. فريق Fitora هيكلمك على ' + f.phone.value.trim() + ' في أقرب وقت.', true);
        f.reset();
      } else {
        return r.text().then(function (t) {
          say(/busy/.test(t) ? 'طلبات كتير النهارده، جرّب بكرة أو كلّمنا على واتساب' : 'حصلت مشكلة، جرّب تاني أو كلّمنا على واتساب');
        });
      }
    }).catch(function () {
      say('مفيش نت أو السيرفر مش متاح، جرّب تاني');
    }).finally(function () { button.disabled = false; });
  });
})();
