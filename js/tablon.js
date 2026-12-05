// ============================================================
//  Tablon estilo Wii: arrastrar los sobres
// ============================================================
// - Si arrastras un sobre, se mueve (y no se abre la carta).
// - Si solo haces clic, se abre la carta como siempre.
// - Las posiciones se guardan en el navegador de cada visitante,
//   asi que si vuelve a entrar, las cartas siguen donde las dejo.
// - El boton ↺ de la barra devuelve todas las cartas a su lugar.

(function () {
  var tablon = document.getElementById("tablon");
  var sobres = document.querySelectorAll("#tablon a.sobre");
  var botonOrdenar = document.getElementById("ordenar-cartas");
  var CLAVE = "tablon-posiciones"; // nombre con el que se guardan las posiciones

  var MOVIMIENTO_MINIMO = 6; // pixeles que hay que mover para que cuente como arrastrar
  var capaArriba = 10;       // para que el ultimo sobre movido quede encima de los demas

  // ---------- Guardar y cargar posiciones ----------

  function cargarPosiciones() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE)) || {};
    } catch (e) {
      return {};
    }
  }

  function guardarPosiciones(posiciones) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(posiciones));
    } catch (e) {
      // Si el navegador no deja guardar, no pasa nada: solo no se recuerda.
    }
  }

  var posiciones = cargarPosiciones();

  // ---------- Mover un sobre ----------

  // Mueve el sobre a (x, y) respecto a su lugar original,
  // sin dejar que se salga del tablon.
  function ponerEn(sobre, x, y) {
    var t = tablon.getBoundingClientRect();
    var s = sobre.getBoundingClientRect();
    var xActual = parseFloat(sobre.style.getPropertyValue("--x")) || 0;
    var yActual = parseFloat(sobre.style.getPropertyValue("--y")) || 0;

    // Donde estaria el sobre si no lo hubieran movido
    var izqOriginal = s.left - xActual;
    var arribaOriginal = s.top - yActual;

    // Limites: el sobre completo tiene que quedar dentro del tablon
    var minX = t.left - izqOriginal;
    var maxX = t.right - s.width - izqOriginal;
    var minY = t.top + 12 - arribaOriginal; // +12 para que la chinche no se corte
    var maxY = t.bottom - s.height - arribaOriginal;

    x = Math.min(Math.max(x, minX), maxX);
    y = Math.min(Math.max(y, minY), maxY);

    sobre.style.setProperty("--x", x + "px");
    sobre.style.setProperty("--y", y + "px");
    return { x: x, y: y };
  }

  // Al cargar la pagina, pone cada sobre donde quedo la ultima vez
  sobres.forEach(function (sobre) {
    var guardada = posiciones[sobre.getAttribute("href")];
    if (guardada) {
      ponerEn(sobre, guardada.x, guardada.y);
    }
  });

  // ---------- Arrastrar ----------

  sobres.forEach(function (sobre) {
    var inicioX, inicioY, baseX, baseY;
    var apretado = false;
    var arrastrando = false;
    var recienArrastrado = false;

    // Evita que el navegador intente arrastrar el enlace como si fuera un archivo
    sobre.addEventListener("dragstart", function (e) {
      e.preventDefault();
    });

    sobre.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return; // solo clic izquierdo (o dedo)
      apretado = true;
      arrastrando = false;
      inicioX = e.clientX;
      inicioY = e.clientY;
      baseX = parseFloat(sobre.style.getPropertyValue("--x")) || 0;
      baseY = parseFloat(sobre.style.getPropertyValue("--y")) || 0;
      sobre.setPointerCapture(e.pointerId);
    });

    sobre.addEventListener("pointermove", function (e) {
      if (!apretado) return;
      var dx = e.clientX - inicioX;
      var dy = e.clientY - inicioY;

      if (!arrastrando && Math.abs(dx) + Math.abs(dy) > MOVIMIENTO_MINIMO) {
        arrastrando = true;
        sobre.classList.add("arrastrando");
        capaArriba++;
        sobre.style.zIndex = capaArriba;
      }

      if (arrastrando) {
        ponerEn(sobre, baseX + dx, baseY + dy);
      }
    });

    function soltar() {
      if (!apretado) return;
      apretado = false;
      if (arrastrando) {
        arrastrando = false;
        recienArrastrado = true; // para que este "clic" no abra la carta
        sobre.classList.remove("arrastrando");
        posiciones[sobre.getAttribute("href")] = {
          x: parseFloat(sobre.style.getPropertyValue("--x")) || 0,
          y: parseFloat(sobre.style.getPropertyValue("--y")) || 0
        };
        guardarPosiciones(posiciones);
      }
    }

    sobre.addEventListener("pointerup", soltar);
    sobre.addEventListener("pointercancel", soltar);

    // Si recien lo arrastraste, cancela el clic para que no se abra la carta
    sobre.addEventListener("click", function (e) {
      if (recienArrastrado) {
        e.preventDefault();
        recienArrastrado = false;
      }
    });
  });

  // ---------- Boton ↺: ordenar las cartas ----------

  if (botonOrdenar) {
    botonOrdenar.addEventListener("click", function () {
      sobres.forEach(function (sobre) {
        sobre.style.removeProperty("--x");
        sobre.style.removeProperty("--y");
        sobre.style.zIndex = "";
      });
      posiciones = {};
      guardarPosiciones(posiciones);
    });
  }
})();
