/* Demo: no password. The panel opens on a fictional school. */
(function () {
  'use strict';
  var form = document.getElementById('login-form');
  var field = document.querySelector('.password-field');
  var label = document.querySelector('label[for="password"]');
  if (field) field.remove();
  if (label) label.remove();
  var note = document.createElement('p');
  note.className = 'demo-note';
  note.innerHTML = 'Demonstração aberta, com uma escola e estudantes <b>fictícios</b>. Nenhum dado real é usado aqui.';
  note.style.cssText = 'margin:6px 0 14px;font-size:14px;line-height:1.45;color:#4b5563;max-width:26em';
  form.insertBefore(note, document.getElementById('login-error'));
  var submit = document.getElementById('login-submit');
  submit.textContent = 'Entrar na demonstração';
  document.getElementById('btn-logout').addEventListener('click', function () { location.reload(); });
  function enter() {
    window.SCHOOL_DATA = window.DEMO_DATA;
    document.getElementById('auth-wall').hidden = true;
    document.getElementById('app').hidden = false;
    document.dispatchEvent(new Event('profe:unlocked'));
    document.getElementById('view').focus({ preventScroll: true });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); enter(); });
  if (/[?&]open\b/.test(location.search)) enter();
})();
