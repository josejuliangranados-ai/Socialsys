console.log("✅ admin.js cargado");
const express = require("express");
const router = express.Router();
const db = require("../db");
router.get("/", (req, res) => {
    res.send("ADMIN OK");
});

// Obtener todos los usuarios
router.get("/usuarios", (req, res) => {

    const sql = `
        SELECT
            id_usuario,
            nombre,
            apellido,
            correo,
            rol,
            activo
        FROM usuarios
        ORDER BY nombre
    `;

    db.query(sql, (err, resultados) => {

        if (err) {
            console.error(err);
            return res.status(500).json([]);
        }

        res.json(resultados);

    });

});

// Activar / Desactivar usuario
router.put("/usuarios/:id", (req, res) => {

    const { activo } = req.body;

    const sql = `
        UPDATE usuarios
        SET activo=?
        WHERE id_usuario=?
    `;

    db.query(sql, [activo, req.params.id], (err) => {

        if (err) {
            return res.status(500).json({
                mensaje: err.message
            });
        }

        res.json({
            mensaje: "Usuario actualizado"
        });

    });

});

// Eliminar usuario
router.delete("/usuarios/:id", (req, res) => {

    db.query(
        "DELETE FROM usuarios WHERE id_usuario=?",
        [req.params.id],
        (err) => {

            if (err) {
                return res.status(500).json({
                    mensaje: err.message
                });
            }

            res.json({
                mensaje: "Usuario eliminado"
            });

        }
    );

});

module.exports = router;