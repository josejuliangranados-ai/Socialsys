const express = require("express");
const router = express.Router();
const db = require("../db");

// Registrar actividad
router.post("/", (req, res) => {

    const { usuario_id, fecha, descripcion, horas } = req.body;

    // Buscar el id_alumno correspondiente al usuario
    const sqlAlumno = `
        SELECT id_alumno
        FROM alumnos
        WHERE id_usuario = ?
    `;

    db.query(sqlAlumno, [usuario_id], (err, resultado) => {

        if (err) {
            return res.status(500).json({ mensaje: err.message });
        }

        if (resultado.length === 0) {
            return res.status(404).json({
                mensaje: "Este usuario no está registrado como alumno."
            });
        }

        const id_alumno = resultado[0].id_alumno;

        const sqlActividad = `
            INSERT INTO actividades
            (id_alumno, fecha, descripcion, horas, estado, fecha_envio)
            VALUES (?, ?, ?, ?, 'Pendiente', NOW())
        `;

        db.query(
            sqlActividad,
            [id_alumno, fecha, descripcion, horas],
            (err) => {

                if (err) {
                    console.error(err);
                    return res.status(500).json({
                        mensaje: err.message
                    });
                }

                res.json({
                    mensaje: "Actividad registrada correctamente"
                });

            }
        );

    });

});
router.get("/pendientes", (req, res) => {

    const sql = `
        SELECT
            a.id_actividad,
            u.nombre,
            u.apellido,
            a.fecha,
            a.descripcion,
            a.horas,
            a.estado
        FROM actividades a
        INNER JOIN alumnos al
            ON a.id_alumno = al.id_alumno
        INNER JOIN usuarios u
            ON al.id_usuario = u.id_usuario
        WHERE a.estado='Pendiente'
        ORDER BY a.fecha_envio ASC
    `;

    db.query(sql,(err,resultados)=>{

        if(err){
            console.error(err);
            return res.status(500).json([]);
        }

        res.json(resultados);

    });

});
router.put("/aprobar/:id",(req,res)=>{

    const sql=`
        UPDATE actividades
        SET estado='Aprobada'
        WHERE id_actividad=?
    `;

    db.query(sql,[req.params.id],(err)=>{

        if(err){
            return res.status(500).json({
                mensaje:err.message
            });
        }

        res.json({
            mensaje:"Actividad aprobada"
        });

    });

});
router.put("/rechazar/:id",(req,res)=>{

    const sql=`
        UPDATE actividades
        SET estado='Rechazada'
        WHERE id_actividad=?
    `;

    db.query(sql,[req.params.id],(err)=>{

        if(err){
            return res.status(500).json({
                mensaje:err.message
            });
        }

        res.json({
            mensaje:"Actividad rechazada"
        });

    });

});
// Historial de actividades validadas
router.get("/historial", (req, res) => {

    const sql = `
        SELECT
            a.id_actividad,
            u.nombre,
            u.apellido,
            a.fecha,
            a.descripcion,
            a.horas,
            a.estado
        FROM actividades a
        INNER JOIN alumnos al
            ON a.id_alumno = al.id_alumno
        INNER JOIN usuarios u
            ON al.id_usuario = u.id_usuario
        WHERE a.estado <> 'Pendiente'
        ORDER BY a.fecha_envio DESC
    `;

    db.query(sql, (err, resultados) => {

        if (err) {
            console.error(err);
            return res.status(500).json([]);
        }

        res.json(resultados);

    });
});
// Reporte de avance por alumno
router.get("/reportes", (req, res) => {

    const sql = `
        SELECT
            u.nombre,
            u.apellido,

            COALESCE(SUM(
                CASE
                    WHEN a.estado='aprobada'
                    THEN a.horas
                    ELSE 0
                END
            ),0) AS horas

        FROM alumnos al

        INNER JOIN usuarios u
            ON al.id_usuario=u.id_usuario

        LEFT JOIN actividades a
            ON al.id_alumno=a.id_alumno

        GROUP BY al.id_alumno

        ORDER BY u.nombre;
    `;

    db.query(sql,(err,resultados)=>{

        if(err){
            console.error(err);
            return res.status(500).json([]);
        }

        res.json(resultados);

    });

});
module.exports = router;
