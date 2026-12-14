const Database = require("better-sqlite3");
const path = require("path");

// Crear o abrir la base de datos
const db = new Database(path.join(__dirname, "flashtech.db"));

// Crear tabla de equipos si no existe
db.exec(`
    CREATE TABLE IF NOT EXISTS equipos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        folio TEXT UNIQUE NOT NULL,
        cliente TEXT NOT NULL,
        telefono TEXT NOT NULL,
        marca TEXT NOT NULL,
        modelo TEXT NOT NULL,
        problema TEXT NOT NULL,
        condicion TEXT,
        tipo_bloqueo TEXT,
        condiciones TEXT,
        estado TEXT DEFAULT 'Pendiente',
        fecha_recepcion DATETIME DEFAULT CURRENT_TIMESTAMP,
        precio_venta REAL DEFAULT 0,
        costo_componentes REAL DEFAULT 0,
        venta_registrada INTEGER DEFAULT 0,
        aplica_garantia INTEGER DEFAULT 0,
        fecha_entrega DATETIME,
        fecha_vencimiento_garantia DATETIME

    )
`);

// Crear tabla de ventas si no existe
db.exec(`
    CREATE TABLE IF NOT EXISTS ventas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        concepto TEXT NOT NULL,
        cantidad INTEGER NOT NULL,
        precio_unitario REAL NOT NULL,
        total REAL NOT NULL,
        fecha_venta DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Migración segura: agregar columnas nuevas a equipos
const columnasActuales = db.prepare("PRAGMA table_info(equipos)").all();
const nombresColumnas = columnasActuales.map(columna => columna.name);

const nuevasColumnas = [
    ["precio_venta", "REAL DEFAULT 0"],
    ["costo_componentes", "REAL DEFAULT 0"],
    ["venta_registrada", "INTEGER DEFAULT 0"],
    ["aplica_garantia", "INTEGER DEFAULT 0"],
    ["fecha_venta", "DATETIME"],
    ["fecha_entrega", "DATETIME"],
    ["fecha_vencimiento_garantia", "DATETIME"]
];

for (const [nombre, tipo] of nuevasColumnas) {
    if (!nombresColumnas.includes(nombre)) {
        db.exec(`ALTER TABLE equipos ADD COLUMN ${nombre} ${tipo}`);
        console.log(`Columna agregada: ${nombre}`);
    }
}

console.log("Base de datos conectada correctamente");

module.exports = db;