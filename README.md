# Integra — sitio (azintegra.com.ar)

    index.html, style.css                     -> /                              (menú "Proyectos")
    siquiman/index.html                       -> /siquiman/                     (menú: 2 opciones)
        proyecto/                             -> /siquiman/proyecto/            (maqueta 3D Les Versants)
        plan-de-negocio/                      -> /siquiman/plan-de-negocio/
    paseo-el-sauce/index.html                 -> /paseo-el-sauce/               (menú: 2 opciones)
        maqueta/                              -> /paseo-el-sauce/maqueta/
        plan-de-negocio/                      -> /paseo-el-sauce/plan-de-negocio/
    _headers                                  -> pide a Google no indexar los proyectos

Sitio estático: no hay que compilar nada.
Probar en tu PC:  python3 -m http.server 8000   y abrir http://localhost:8000
