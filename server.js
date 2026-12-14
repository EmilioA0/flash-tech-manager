
const express = require("express");
const ExcelJS = require("exceljs");
const path = require("path");
const fs = require("fs");
const db = require("./database");

const app = express();
const PORT = 3000;
const carpetaRespaldos = path.join(__dirname, "respaldos");

if (!fs.existsSync(carpetaRespaldos)) {
    fs.mkdirSync(carpetaRespaldos);
}

app.use(express.json());
app.use(express.static(path.join(__dirname, "frontend")));

// Crear respaldo de la base de datos
app.get("/api/respaldo", async (req, res) => {
    try {
        const fecha = new Date().toISOString()
            .replace(/:/g, "-")
            .replace(/\./g, "-");

        const archivoRespaldo = path.join(
            carpetaRespaldos,
            `flashtech-${fecha}.db`
        );

        await db.backup(archivoRespaldo);

        res.download(archivoRespaldo);
    } catch (error) {
        console.error("Error al crear respaldo:", error);
        res.status(500).json({
            mensaje: "No se pudo crear el respaldo"
        });
    }
});


// Ruta de prueba
app.get("/api/estado", (req, res) => {
    res.json({
        mensaje: "Flash Tech Manager está funcionando",
        estado: "Servidor activo"
    });
});

// Registrar un equipo
app.post("/api/equipos", (req, res) => {
    try {
        const equipo = req.body;

        // Generar folio
        const siguienteId = db.prepare(
            "SELECT IFNULL(MAX(id), 0) + 1 AS siguiente FROM equipos"
        ).get().siguiente;

        const folio = `FTM-${String(siguienteId).padStart(4, "0")}`;

        // Guardar en SQLite
        const guardar = db.prepare(`
            INSERT INTO equipos (
                folio, cliente, telefono, marca, modelo,
                problema, condicion, tipo_bloqueo, condiciones
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        guardar.run(
            folio,
            equipo.cliente,
            equipo.telefono,
            equipo.marca,
            equipo.modelo,
            equipo.problema,
            equipo.condicion,
            equipo.tipoBloqueo,
            equipo.condiciones
        );

        res.status(201).json({
            mensaje: "Equipo registrado correctamente",
            folio: folio
        });

    } catch (error) {
        console.error("Error al guardar equipo:", error);

        res.status(500).json({
            mensaje: "Error al registrar el equipo"
        });
    }
});

// Actualizar estado de un equipo mediante su folio

app.patch("/api/equipos/:folio/estado", (req, res) => {
    try {
        const { folio } = req.params;
        const { estado } = req.body;

        const estadosPermitidos = [
            "Pendiente",
            "En diagnóstico",
            "En reparación",
            "Terminado",
            "Entregado"
        ];

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                mensaje: "Estado no válido"
            });
        }

        const equipo = db.prepare(`
            SELECT * FROM equipos WHERE folio = ?
        `).get(folio);

        if (!equipo) {
            return res.status(404).json({
                mensaje: "Equipo no encontrado"
            });
        }

        if (estado === "Entregado" && equipo.aplica_garantia === 1) {
            db.prepare(`
                UPDATE equipos
                SET estado = ?,
                    fecha_entrega = COALESCE(fecha_entrega, CURRENT_TIMESTAMP),
                    fecha_vencimiento_garantia = COALESCE(
                        fecha_vencimiento_garantia,
                        DATETIME('now', 'localtime', '+30 days')
                    )
                WHERE folio = ?
            `).run(estado, folio);

        } else {
            db.prepare(`
                UPDATE equipos
                SET estado = ?
                WHERE folio = ?
            `).run(estado, folio);
        }

        res.json({
            mensaje: "Estado actualizado correctamente",
            folio,
            estado
        });

    } catch (error) {
        console.error("Error al actualizar estado:", error);

        res.status(500).json({
            mensaje: "Error al actualizar el estado"
        });
    }
});

// Consultar estadísticas del dashboard

app.g
app.get("/api/estadisticas", (req, res) => {
    try {
        const pendientes = db.prepare(`
            SELECT COUNT(*) AS total
            FROM equipos
            WHERE estado IN (
                'Pendiente',
                'En diagnóstico',
                'En reparación'
            )
        `).get().total;

        const terminados = db.prepare(`
            SELECT COUNT(*) AS total
            FROM equipos
            WHERE estado = 'Terminado'
        `).get().total;

        const ventasHoy = db.prepare(`
            SELECT COALESCE(SUM(precio_venta), 0) AS total
            FROM equipos
            WHERE venta_registrada = 1
            AND DATE(fecha_venta) = DATE('now', 'localtime')
        `).get().total;

        const gananciaHoy = db.prepare(`
            SELECT COALESCE(
                SUM(precio_venta - costo_componentes), 0
            ) AS total
            FROM equipos
            WHERE venta_registrada = 1
            AND DATE(fecha_venta) = DATE('now', 'localtime')
        `).get().total;

        const pendientesVenta = db.prepare(`
            SELECT COUNT(*) AS total
            FROM equipos
            WHERE estado = 'Terminado'
            AND venta_registrada = 0
        `).get().total;

        res.json({
            pendientes,
            terminados,
            ventasHoy,
            gananciaHoy,
            pendientesVenta
        });

    } catch (error) {
        console.error("Error al consultar estadísticas:", error);
        res.status(500).json({
            mensaje: "Error al obtener estadísticas"
        });
    }
});

// Consultar todos los equipos
app.get("/api/equipos", (req, res) => {
    try {
        const equipos = db.prepare(`
            SELECT * FROM equipos
            ORDER BY id DESC
        `).all();

        res.json(equipos);

    } catch (error) {
        console.error("Error al consultar equipos:", error);

        res.status(500).json({
            mensaje: "Error al obtener los equipos"
        });
    }
});

// Obtener equipos terminados que todavía no tienen una venta registrada
app.get("/api/equipos-para-venta", (req, res) => {
    try {
        const equipos = db.prepare(`
            SELECT *
            FROM equipos
            WHERE estado = 'Terminado'
            AND venta_registrada = 0
            ORDER BY id DESC
        `).all();

        res.json(equipos);

    } catch (error) {
        console.error("Error al consultar equipos para venta:", error);
        res.status(500).json({
            mensaje: "Error al obtener equipos para venta"
        });
    }
});

// Registrar la venta de un equipo terminado
app.post("/api/equipos/:folio/venta", (req, res) => {
    try {
        const { precio_venta, costo_componentes, aplica_garantia } = req.body;

        const precio = Number(precio_venta);
        const costo = Number(costo_componentes);

        if (
            !Number.isFinite(precio) ||
            !Number.isFinite(costo) ||
            precio < 0 ||
            costo < 0 ||
            ![true, false, 0, 1].includes(aplica_garantia)
        ) {
            return res.status(400).json({
                mensaje: "Los datos de la venta no son válidos"
            });
        }

        const equipo = db.prepare(`
            SELECT * FROM equipos WHERE folio = ?
        `).get(req.params.folio);

        if (!equipo) {
            return res.status(404).json({
                mensaje: "No se encontró el equipo"
            });
        }

        if (equipo.estado !== "Terminado") {
            return res.status(400).json({
                mensaje: "El equipo todavía no está terminado"
            });
        }

        if (equipo.venta_registrada === 1) {
            return res.status(400).json({
                mensaje: "Este equipo ya tiene una venta registrada"
            });
        }

        const resultado = db.prepare(`
            UPDATE equipos
            SET precio_venta = ?,
                costo_componentes = ?,
                venta_registrada = 1,
                aplica_garantia = ?,
                fecha_venta = CURRENT_TIMESTAMP
            WHERE folio = ?
            AND estado = 'Terminado'
            AND venta_registrada = 0
        `).run(
            precio,
            costo,
            Number(aplica_garantia),
            req.params.folio
        );

        if (resultado.changes === 0) {
            return res.status(409).json({
                mensaje: "No se pudo registrar la venta. Verifica el estado del equipo."
            });
        }

        res.json({
            mensaje: "Venta registrada correctamente",
            precio_venta: precio,
            costo_componentes: costo,
            ganancia: precio - costo
        });

    } catch (error) {
        console.error("Error al registrar venta:", error);
        res.status(500).json({
            mensaje: "Error al registrar la venta"
        });
    }
});


// Exportar equipos a Excel
app.get("/api/exportar-equipos", async (req, res) => {
    try {
        const equipos = db.prepare(`
            SELECT * FROM equipos
            ORDER BY id DESC
        `).all();

        const libro = new ExcelJS.Workbook();
        const hoja = libro.addWorksheet("Equipos");

        hoja.columns = [
            { header: "Folio", key: "folio", width: 16 },
            { header: "Cliente", key: "cliente", width: 25 },
            { header: "Teléfono", key: "telefono", width: 16 },
            { header: "Marca", key: "marca", width: 16 },
            { header: "Modelo", key: "modelo", width: 20 },
            { header: "Problema", key: "problema", width: 35 },
            { header: "Estado", key: "estado", width: 20 },
            { header: "Fecha de registro", key: "fecha_registro", width: 22 }
        ];

        hoja.addRows(equipos);

        // Estilo de encabezados
        hoja.getRow(1).font = {
            bold: true,
            color: { argb: "FFFFFFFF" }
        };

        hoja.getRow(1).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFD62828" }
        };

        // Filtros y encabezado fijo
        hoja.autoFilter = "A1:H1";
        hoja.views = [{ state: "frozen", ySplit: 1 }];

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="equipos.xlsx"'
        );

        await libro.xlsx.write(res);
        res.end();

    } catch (error) {
        console.error("Error al exportar equipos:", error);
        res.status(500).json({ mensaje: "Error al exportar equipos" });
    }
});
// Registrar una venta
app.post("/api/ventas", (req, res) => {
    try {
        const { concepto, cantidad, precio_unitario } = req.body;

        // Validar información
        if (
            typeof concepto !== "string" ||
            !concepto.trim() ||
            !Number.isInteger(cantidad) ||
            cantidad <= 0 ||
            !Number.isFinite(precio_unitario) ||
            precio_unitario < 0
        ) {
            return res.status(400).json({
                mensaje: "Los datos de la venta no son válidos"
            });
        }

        // Calcular total
        const total = cantidad * precio_unitario;

        // Guardar venta en SQLite
        const guardar = db.prepare(`
            INSERT INTO ventas (
                concepto, cantidad, precio_unitario, total
            ) VALUES (?, ?, ?, ?)
        `);

        const resultado = guardar.run(
            concepto.trim(),
            cantidad,
            precio_unitario,
            total
        );

        res.status(201).json({
            mensaje: "Venta registrada correctamente",
            id: resultado.lastInsertRowid,
            total
        });

    } catch (error) {
        console.error("Error al registrar venta:", error);

        res.status(500).json({
            mensaje: "Error al registrar la venta"
        });
    }
});

// Exportar ventas a Excel
app.get("/api/exportar-ventas", async (req, res) => {
    try {
        const ventas = db.prepare(`
            SELECT
                folio,
                cliente,
                marca,
                modelo,
                precio_venta,
                costo_componentes,
                (precio_venta - costo_componentes) AS ganancia,
                aplica_garantia,
                fecha_venta
            FROM equipos
            WHERE venta_registrada = 1
            ORDER BY fecha_venta DESC
        `).all();

        const libro = new ExcelJS.Workbook();
        const hoja = libro.addWorksheet("Ventas");

        hoja.columns = [
            { header: "Folio", key: "folio", width: 16 },
            { header: "Cliente", key: "cliente", width: 25 },
            { header: "Marca", key: "marca", width: 16 },
            { header: "Modelo", key: "modelo", width: 20 },
            { header: "Precio de venta", key: "precio_venta", width: 18 },
            { header: "Costo de componentes", key: "costo_componentes", width: 22 },
            { header: "Ganancia", key: "ganancia", width: 18 },
            { header: "Garantía", key: "aplica_garantia", width: 14 },
            { header: "Fecha de venta", key: "fecha_venta", width: 22 }
        ];

        hoja.addRows(ventas);

        // Encabezados
        hoja.getRow(1).font = {
            bold: true,
            color: { argb: "FFFFFFFF" }
        };

        hoja.getRow(1).fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFD62828" }
        };

        // Formato de moneda
        ["E", "F", "G"].forEach(columna => {
            hoja.getColumn(columna).numFmt = '"$"#,##0.00';
        });

        // Mostrar garantía como Sí o No
        hoja.getColumn("H").eachCell((celda, numeroFila) => {
            if (numeroFila > 1) {
                celda.value = celda.value === 1 ? "Sí" : "No";
            }
        });

        // Filtros y encabezado fijo
        hoja.autoFilter = "A1:I1";
        hoja.views = [{ state: "frozen", ySplit: 1 }];

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="ventas.xlsx"'
        );

        await libro.xlsx.write(res);
        res.end();

    } catch (error) {
        console.error("Error al exportar ventas:", error);
        res.status(500).json({ mensaje: "Error al exportar ventas" });
    }
});

app.get("/api/garantias", (req, res) => {
    try {
        const garantias = db.prepare(`
            SELECT
                folio,
                cliente,
                marca,
                modelo,
                fecha_entrega,
                fecha_vencimiento_garantia,
                CAST(
                    JULIANDAY(fecha_vencimiento_garantia) -
                    JULIANDAY('now', 'localtime')
                    AS INTEGER
                ) AS dias_restantes
            FROM equipos
            WHERE aplica_garantia = 1
            AND estado = 'Entregado'
            AND fecha_vencimiento_garantia >= DATETIME('now', 'localtime')
            ORDER BY fecha_vencimiento_garantia ASC
        `).all();

        res.json(garantias);

    } catch (error) {
        console.error("Error al consultar garantías:", error);

        res.status(500).json({
            mensaje: "Error al obtener las garantías"
        });
    }
});

// Consultar todas las ventas

app.get("/api/ventas", (req, res) => {
    try {
        const ventas = db.prepare(`
            SELECT
                folio,
                cliente,
                marca,
                modelo,
                precio_venta,
                costo_componentes,
                (precio_venta - costo_componentes) AS ganancia,
                aplica_garantia,
                fecha_venta
            FROM equipos
            WHERE venta_registrada = 1
            ORDER BY fecha_venta DESC
        `).all();

        res.json(ventas);

    } catch (error) {
        console.error("Error al consultar ventas:", error);

        res.status(500).json({
            mensaje: "Error al obtener las ventas"
        });
    }
});



app.get("/api/ganancias-semanales", (req, res) => {
    try {
        const ganancias = db.prepare(`
            WITH RECURSIVE dias(fecha, numero) AS (
                SELECT DATE('now', 'localtime', '-6 days'), 0

                UNION ALL

                SELECT DATE(fecha, '+1 day'), numero + 1
                FROM dias
                WHERE numero < 6
            )

            SELECT
                dias.fecha AS dia,
                COALESCE(
                    SUM(equipos.precio_venta - equipos.costo_componentes),
                    0
                ) AS ganancia
            FROM dias
            LEFT JOIN equipos
                ON equipos.venta_registrada = 1
                AND DATE(equipos.fecha_venta, 'localtime') = dias.fecha
            GROUP BY dias.fecha
            ORDER BY dias.fecha ASC
        `).all();

        res.json(ganancias);

    } catch (error) {
        console.error("Error al consultar ganancias:", error);

        res.status(500).json({
            mensaje: "Error al obtener las ganancias semanales"
        });
    }
});

// Iniciar servidor (siempre al final)
app.listen(PORT, () => {
    console.log(`Servidor activo en http://localhost:${PORT}`);
});
