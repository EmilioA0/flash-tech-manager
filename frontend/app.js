
document.addEventListener("DOMContentLoaded", function() {



async function cargarVentas() {
    try {
        const respuesta = await fetch("/api/ventas");
        const ventas = await respuesta.json();

        const lista = document.getElementById("lista-ventas");

        if (ventas.length === 0) {
            lista.innerHTML = "<p>No hay ventas registradas.</p>";
            return;
        }

        lista.innerHTML = `
            <div class="tabla-contenedor">
                <table class="tabla-ventas">
                    <thead>
                        <tr>
                            <th>Folio</th>
                            <th>Cliente</th>
                            <th>Equipo</th>
                            <th>Cobro</th>
                            <th>Componentes</th>
                            <th>Ganancia</th>
                            <th>Garantía</th>
                            <th>Fecha</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${ventas.map(venta => `
                            <tr>
                                <td>${venta.folio}</td>
                                <td>${venta.cliente}</td>
                                <td>${venta.marca} ${venta.modelo}</td>
                                <td>${Number(venta.precio_venta).toLocaleString("es-MX", { style: "currency", currency: "MXN" })}</td>
                                <td>${Number(venta.costo_componentes).toLocaleString("es-MX", { style: "currency", currency: "MXN" })}</td>
                                <td>${Number(venta.ganancia).toLocaleString("es-MX", { style: "currency", currency: "MXN" })}</td>
                                <td>${venta.aplica_garantia ? "Sí" : "No"}</td>
                                <td>${venta.fecha_venta}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Error al cargar ventas:", error);
    }
}

async function cargarGarantias() {
    try {
        const respuesta = await fetch("/api/garantias");
        const garantias = await respuesta.json();

        const lista = document.getElementById("lista-garantias");

        if (garantias.length === 0) {
            lista.innerHTML = "<p>No hay garantías activas.</p>";
            return;
        }

        lista.innerHTML = `
            <div class="tabla-contenedor">
                <table class="tabla-ventas">
                    <thead>
                        <tr>
                            <th>Folio</th>
                            <th>Cliente</th>
                            <th>Equipo</th>
                            <th>Fecha de entrega</th>
                            <th>Vencimiento</th>
                            <th>Días restantes</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${garantias.map(equipo => `
                            <tr>
                                <td>${equipo.folio}</td>
                                <td>${equipo.cliente}</td>
                                <td>${equipo.marca} ${equipo.modelo}</td>
                                <td>${equipo.fecha_entrega}</td>
                                <td>${equipo.fecha_vencimiento_garantia}</td>
                                <td>${Math.max(0, equipo.dias_restantes)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Error al cargar garantías:", error);
    }
}

async function cargarGraficaGanancias() {
    try {
        const respuesta = await fetch("/api/ganancias-semanales");
        const datos = await respuesta.json();

        const grafica = document.getElementById("grafica-ganancias");
        const totalElemento = document.getElementById("total-ganancia-semanal");

        const formatoMXN = valor =>
            Number(valor).toLocaleString("es-MX", {
                style: "currency",
                currency: "MXN"
            });

        const total = datos.reduce(
            (acumulado, dia) => acumulado + Number(dia.ganancia),
            0
        );

        totalElemento.textContent = formatoMXN(total);

        const maxGanancia = Math.max(
            ...datos.map(dia => Number(dia.ganancia)),
            1
        );

        grafica.innerHTML = `
            <div class="grafica-barras">
                ${datos.map(dia => {
                    const ganancia = Number(dia.ganancia);
                    const altura = (ganancia / maxGanancia) * 100;

                    const fecha = new Date(dia.dia + "T00:00:00");

                    const nombreDia = fecha.toLocaleDateString("es-MX", {
                        weekday: "short"
                    });

                    return `
                        <div class="dia-grafica">
                            <span class="valor-grafica">
                                ${formatoMXN(ganancia)}
                            </span>

                            <div class="barra-contenedor">
                                <div
                                    class="barra-grafica"
                                    style="height: ${altura}%"
                                ></div>
                            </div>

                            <span class="nombre-dia">
                                ${nombreDia}
                            </span>
                        </div>
                    `;
                }).join("")}
            </div>
        `;

    } catch (error) {
        console.error("Error al cargar gráfica de ganancias:", error);
    }
}



    console.log("FLASH TECH MANAGER: JAVASCRIPT CARGADO");

    const sidebar = document.getElementById("sidebar");
    const toggleSidebar = document.getElementById("toggle-sidebar");

    toggleSidebar.addEventListener("click", function() {
        sidebar.classList.toggle("collapsed");
    });

    const formularioRecepcion = document.getElementById("form-recepcion");
    // Navegación del dashboard

// Vistas del dashboard
const vistas = {
    inicio: document.getElementById("vista-inicio"),
    pendientes: document.getElementById("seccion-pendientes"),
    ventas: document.getElementById("seccion-ventas"),
    terminados: document.getElementById("seccion-terminados"),
    historial: document.getElementById("seccion-historial"),
    garantias: document.getElementById("seccion-garantias")
};

// Botones del menú
const menus = {
    inicio: document.getElementById("menu-inicio"),
    pendientes: document.getElementById("menu-pendientes"),
    ventas: document.getElementById("menu-ventas"),
    terminados: document.getElementById("menu-terminados"),
    historial: document.getElementById("menu-historial"),
    garantias: document.getElementById("menu-garantias")
};

const botonRespaldo = document.getElementById("btn-respaldo");
const botonExportarEquipos = document.getElementById("btn-exportar-equipos");
const botonExportarVentas = document.getElementById("btn-exportar-ventas");

botonExportarEquipos.addEventListener("click", function() {
    window.location.href = "/api/exportar-equipos";
});

botonExportarVentas.addEventListener("click", function() {
    window.location.href = "/api/exportar-ventas";
});

botonRespaldo.addEventListener("click", function() {
    window.location.href = "/api/respaldo";
});

// Mostrar una vista
function mostrarVista(nombre) {

    Object.values(vistas).forEach(vista => {
        vista.hidden = true;
    });

    vistas[nombre].hidden = false;

    Object.values(menus).forEach(menu => {
        menu.classList.remove("active");
    });

    menus[nombre].classList.add("active");
    if (nombre=="garantias"){
        cargarGarantias();
    }
}

// Eventos del menú
Object.entries(menus).forEach(([nombre, menu]) => {

    menu.addEventListener("click", function(event) {
        event.preventDefault();
        mostrarVista(nombre);
    });

});
    formularioRecepcion.addEventListener("submit", async function(event) {
    event.preventDefault();

    const datos = new FormData(formularioRecepcion);

    const equipo = {
        cliente: datos.get("cliente"),
        telefono: datos.get("telefono"),
        marca: datos.get("marca"),
        modelo: datos.get("modelo"),
        problema: datos.get("problema"),
        condicion: datos.get("condicion"),
        tipoBloqueo: datos.get("tipo-bloqueo"),
        condiciones: datos.get("condiciones")
    };

    try {
        const respuesta = await fetch("/api/equipos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(equipo)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje);
        }

        alert(`Equipo registrado: ${resultado.folio}`);

        formularioRecepcion.reset();

        await cargarEquipos();
        await cargarEstadisticas();

    } catch (error) {
        console.error("Error al registrar equipo:", error);
        alert("No se pudo registrar el equipo.");
    }
});

async function cargarEstadisticas() {
    try {
        const respuesta = await fetch("/api/estadisticas");
        const datos = await respuesta.json();

        const formatoMXN = valor =>
            Number(valor).toLocaleString("es-MX", {
                style: "currency",
                currency: "MXN"
            });

        document.getElementById("contador-ventas").textContent =
            formatoMXN(datos.ventasHoy);

        document.getElementById("contador-pendientes").textContent =
            datos.pendientes;

        document.getElementById("contador-terminados").textContent =
            datos.terminados;

        document.getElementById("total-ingresos").textContent =
            formatoMXN(datos.ventasHoy);

        document.getElementById("total-ganancia").textContent =
            formatoMXN(datos.gananciaHoy);

    } catch (error) {
        console.error("Error al cargar estadísticas:", error);
    }
}

async function cargarEquiposParaVenta() {
    try {
        const respuesta = await fetch("/api/equipos-para-venta");
        const equipos = await respuesta.json();

        const lista = document.getElementById("lista-equipos-venta");

        if (equipos.length === 0) {
            lista.innerHTML = "<p>No hay equipos pendientes de venta.</p>";
            return;
        }

// Calcular ganancia de la venta
const precioVentaNuevo = document.getElementById("precio-venta");
const costoComponentes = document.getElementById("costo-componentes");
const gananciaCalculada = document.getElementById("ganancia-calculada");

function calcularGanancia() {
    const precio = Number(precioVentaNuevo.value);
    const costo = Number(costoComponentes.value);

    const ganancia = precio - costo;

    gananciaCalculada.textContent = ganancia.toLocaleString("es-MX", {
        style: "currency",
        currency: "MXN"
    });
}

// Registrar venta del equipo
const formularioRegistroVenta = document.getElementById("form-registro-venta");
const cancelarVenta = document.getElementById("cancelar-venta");

cancelarVenta.addEventListener("click", function() {
    formularioRegistroVenta.reset();

    calcularGanancia();

    document.getElementById("formulario-registro-venta").hidden = true;

    document.getElementById("equipo-seleccionado").textContent = "";

    folioVentaSeleccionado = null;
});

let folioVentaSeleccionado = null;

formularioRegistroVenta.addEventListener("submit", async function(event) {
    event.preventDefault();

    const datos = {
        precio_venta: Number(precioVentaNuevo.value),
        costo_componentes: Number(costoComponentes.value),
        aplica_garantia: Number(
            document.getElementById("aplica-garantia").value
        )
    };

    if (
        precioVentaNuevo.value === "" ||
        costoComponentes.value === "" ||
        datos.precio_venta < 0 ||
        datos.costo_componentes < 0
    ) {
        alert("Introduce importes válidos.");
        return;
    }

    if (!folioVentaSeleccionado) {
        alert("No hay ningún equipo seleccionado.");
        return;
    }

    try {
        const respuesta = await fetch(
            `/api/equipos/${encodeURIComponent(folioVentaSeleccionado)}/venta`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            alert(resultado.mensaje);
            return;
        }

        alert(
            `¡Venta registrada!\nGanancia: ${resultado.ganancia.toLocaleString("es-MX", {
                style: "currency",
                currency: "MXN"
            })}`
        );

        formularioRegistroVenta.reset();
        calcularGanancia();

        document.getElementById("formulario-registro-venta").hidden = true;

        folioVentaSeleccionado = null;

        await cargarEquiposParaVenta();
        await cargarEstadisticas();
        await cargarEquipos();
        await cargarGraficaGanancias();

    } catch (error) {
        console.error("Error al registrar venta:", error);
        alert("No se pudo registrar la venta.");
    }
});


precioVentaNuevo.addEventListener("input", calcularGanancia);
costoComponentes.addEventListener("input", calcularGanancia);


lista.innerHTML = equipos.map(equipo => `
    <div class="equipo-venta">
        <h4>${equipo.folio}</h4>
        <p><strong>Cliente:</strong> ${equipo.cliente}</p>
        <p><strong>Equipo:</strong> ${equipo.marca} ${equipo.modelo}</p>
        <p><strong>Problema:</strong> ${equipo.problema}</p>

        <button
            class="btn-registrar-venta"
            data-folio="${equipo.folio}"
            data-equipo="${equipo.marca} ${equipo.modelo}"
        >
            Registrar venta
        </button>
    </div>
`).join("");

// Detectar clic en Registrar venta
lista.querySelectorAll(".btn-registrar-venta").forEach(boton => {
    boton.addEventListener("click", function() {
        const folio = this.dataset.folio;
        folioVentaSeleccionado = folio;
        const equipo = this.dataset.equipo;

        document.getElementById("equipo-seleccionado").textContent =
            `${folio} - ${equipo}`;

        document.getElementById("formulario-registro-venta").hidden = false;
    });
});


    } catch (error) {
        console.error("Error al cargar equipos para venta:", error);
    }
}


    // Consultar equipos registrados

async function cargarEquipos() {
    try {
        const respuesta = await fetch("/api/equipos");
        const equipos = await respuesta.json();

        // Función para construir la tabla de equipos
        function mostrarEquipos(idLista, registros) {
            const lista = document.getElementById(idLista);

            if (registros.length === 0) {
                lista.innerHTML = "<p>No hay equipos registrados.</p>";
                return;
            }
lista.innerHTML = `
    <div class="tabla-contenedor">
        <table class="tabla-ventas">
   <thead>
                        <tr>
                            <th>Folio</th>
                            <th>Cliente</th>
                            <th>Equipo</th>
                            <th>Problema</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${registros.map(equipo => `
                            <tr>
                                <td>${equipo.folio}</td>
                                <td>${equipo.cliente}</td>
                                <td>${equipo.marca} ${equipo.modelo}</td>
                                <td>${equipo.problema}</td>
                                <td>
                                    <select class="selector-estado" data-folio="${equipo.folio}">
                                        <option value="Pendiente" ${equipo.estado === "Pendiente" ? "selected" : ""}>Pendiente</option>
                                        <option value="En diagnóstico" ${equipo.estado === "En diagnóstico" ? "selected" : ""}>En diagnóstico</option>
                                        <option value="En reparación" ${equipo.estado === "En reparación" ? "selected" : ""}>En reparación</option>
                                        <option value="Terminado" ${equipo.estado === "Terminado" ? "selected" : ""}>Terminado</option>
                                        <option value="Entregado" ${equipo.estado === "Entregado" ? "selected" : ""}>Entregado</option>
                                    </select>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
        </table>
    </div>
`;

                        }
        // Mostrar todos los equipos en Inicio e Historial
        mostrarEquipos("lista-equipos", equipos);
        mostrarEquipos("lista-historial", equipos);
        // Buscador del historial
const buscador = document.getElementById("buscar-folio");

if (buscador) {
    buscador.addEventListener("input", function() {
        const busqueda = buscador.value.toLowerCase().trim();

        const filtrados = equipos.filter(equipo =>
            equipo.folio.toLowerCase().includes(busqueda) ||
            equipo.cliente.toLowerCase().includes(busqueda) ||
            equipo.marca.toLowerCase().includes(busqueda) ||
            equipo.modelo.toLowerCase().includes(busqueda)
        );

        mostrarEquipos("lista-historial", filtrados);
    });
}   

        // Filtrar equipos pendientes
        const pendientes = equipos.filter(equipo =>
            ["Pendiente", "En diagnóstico", "En reparación"].includes(equipo.estado)
        );

        mostrarEquipos("lista-pendientes", pendientes);

        // Filtrar equipos terminados
        const terminados = equipos.filter(equipo =>
            equipo.estado === "Terminado"
        );

        mostrarEquipos("lista-terminados", terminados);

        // Eventos para actualizar estados
        document.querySelectorAll(".selector-estado").forEach(selector => {
            selector.addEventListener("change", async function() {
                const folio = this.dataset.folio;
                const nuevoEstado = this.value;

                try {
                    const respuesta = await fetch(`/api/equipos/${folio}/estado`, {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            estado: nuevoEstado
                        })
                    });

                    const resultado = await respuesta.json();

                    if (!respuesta.ok) {
                        throw new Error(resultado.mensaje);
                    }

                    alert(`Equipo ${folio}: ${resultado.estado}`);

                    await cargarEquipos();
                    await cargarEstadisticas();
                    await cargarEquiposParaVenta();
                    cargarVentas();

                } catch (error) {
                    console.error("Error al actualizar estado:", error);
                    alert("No se pudo actualizar el estado.");
                }
            });
        });

    } 
    catch (error) {
        console.error("Error al cargar equipos:", error);
    }
}
    // Cargar equipos al abrir el dashboard
    cargarEquipos();
    cargarEstadisticas();
    cargarVentas();
    cargarEquiposParaVenta();
    cargarGraficaGanancias();

});
