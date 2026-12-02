/* countdown.js — reemplaza la fecha de [data-countdown] por los días restantes.
   Sin JS se ve la fecha, que ya es útil. */
(function () {
  'use strict';
  document.querySelectorAll('[data-countdown]').forEach(function (el) {
    var objetivo = new Date(el.dataset.fecha + 'T00:00:00');
    var dias = Math.ceil((objetivo - new Date()) / 86400000);
    if (isNaN(dias) || dias < 0) return;
    el.innerHTML = 'Faltan <strong>' + dias + '</strong> días para la competencia';
  });
})();
