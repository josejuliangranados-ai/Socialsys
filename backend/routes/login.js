const express = require("express");
const router = express.Router();
const db = require("../db");

router.post("/", (req, res) => {

    const { correo, pass, rol } = req.body;

    const sql = `
        SELECT *
        FROM usuarios
        WHERE correo = ?
        AND contraseña = ?
        AND rol = ?
        AND activo = 1
    `;

    db.query(sql, [correo, pass, rol], (err, resultados) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                mensaje: "Error en la base de datos"
            });
        }

        if (resultados.length === 0) {
            return res.status(401).json({
                mensaje: "Correo, contraseña o rol incorrecto."
            });
        }

        const usuario = resultados[0];

        res.json({
            mensaje: "Login correcto",
            usuario: {
                id: usuario.id_usuario,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });

    });

});

module.exports = router;