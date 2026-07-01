const mysql = require("mysql2");

// Crear conexión
const conexion = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "servicio_social"
});

// Conectar
conexion.connect((err) => {
    if (err) {
        console.error("❌ Error al conectar con MySQL:", err);
    } else {
        console.log("✅ Base de datos conectada correctamente.");
    }
});

module.exports = conexion;