# Integra — sitio (azintegra.com.ar)

    index.html                          -> azintegra.com.ar/                          ("Integra")
    style.css
    siquiman/index.html                 -> azintegra.com.ar/siquiman/                 (menú con 2 botones)
    siquiman/menu.css
    siquiman/proyecto/                  -> azintegra.com.ar/siquiman/proyecto/        (maqueta 3D Les Versants)
        index.html, app.js, img/
    siquiman/plan-de-negocio/           -> azintegra.com.ar/siquiman/plan-de-negocio/ (plan para inversores)
        index.html, model.js, img/
    _headers                            -> pide a Google no indexar /siquiman

Sitio estático: no hay que compilar nada.
Probar en tu PC:  python3 -m http.server 8000   y abrir http://localhost:8000
