/* ═══════════════════════════════════════════════════════
   index.js · Servidor Backend (SocialSys) - 100% CORREGIDO
   CBTis No. 171 "Mariano Abasolo"
═══════════════════════════════════════════════════════ */

const express = require('express');
const cors = require('cors');
const pool = require('./db'); 
require('dotenv').config();

const app = express();

// Middleware para permitir peticiones desde tu frontend (index.html)
app.use(cors());
// Middleware para que Express pueda entender formatos JSON en el body
app.use(express.json());


// ───────────────────────────────────────────────────────
// RUTA DE CONTROL: VERIFICAR ESTADO DEL BACKEND Y MYSQL
// ───────────────────────────────────────────────────────
app.get('/api/prueba', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT NOW() AS hora_actual');
    res.json({
      mensaje: "¡Conexión exitosa a MySQL desde SocialSys!",
      datos: rows[0]
    });
  } catch (error) {
    res.status(500).json({ 
      mensaje: "Error interno al conectar a la base de datos", 
      error: error.message 
    });
  }
});


// ───────────────────────────────────────────────────────
// RUTA: AUTENTICACIÓN (LOGIN)
// ───────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  const { correo, pass, rol } = req.body; 
  try {
    // Corregido para usar id_usuario, contraseña y activo
    const [rows] = await pool.query(
      'SELECT id_usuario AS id, nombre, apellido, correo, rol, activo FROM usuarios WHERE correo = ? AND contraseña = ? AND rol = ?',
      [correo, pass, rol]
    );

    if (rows.length === 0) {
      return res.status(401).json({ mensaje: "Correo, contraseña o rol incorrectos." });
    }

    if (rows[0].activo !== 1) {
      return res.status(403).json({ mensaje: "Esta cuenta se encuentra desactivada del sistema." });
    }

    res.json({ mensaje: "Ingreso exitoso", usuario: rows[0] });
  } catch (error) {
    res.status(500).json({ mensaje: "Error en el servidor", error: error.message });
  }
});


// ───────────────────────────────────────────────────────
// RUTAS: GESTIÓN DE ACTIVIDADES (ALUMNOS) - 100% ADAPTADO
// ───────────────────────────────────────────────────────

// 1. Guardar una nueva actividad en la BD
app.post('/api/actividades', async (req, res) => {
  const { usuario_id, fecha, descripcion, horas } = req.body; // El frontend manda usuario_id
  try {
    // Mapeamos usuario_id a tu columna real: id_alumno
    await pool.query(
      'INSERT INTO actividades (id_alumno, fecha, descripcion, horas, fecha_envio) VALUES (?, ?, ?, ?, NOW())',
      [usuario_id, fecha, descripcion, horas]
    );
    res.json({ mensaje: "Actividad guardada exitosamente." });
  } catch (error) {
    console.error("Error al guardar actividad:", error);
    res.status(500).json({ mensaje: "Error al guardar la actividad", error: error.message });
  }
});

// 2. Obtener el historial de actividades de un alumno específico
app.get('/api/actividades/alumno/:id', async (req, res) => {
  try {
    // Renombramos tus columnas id_actividad y id_alumno para que el frontend las entienda
    const [rows] = await pool.query(
      `SELECT id_actividad AS id, DATE_FORMAT(fecha, '%Y-%m-%d') as fecha, descripcion as 'desc', horas, estado 
       FROM actividades WHERE id_alumno = ? ORDER BY fecha DESC`,
      [req.params.id]
    );
    
    res.json(Array.isArray(rows) ? rows : []);
  } catch (error) {
    console.error("Error al obtener actividades:", error);
    res.json([]); // Retorna arreglo vacío para evitar romper el forEach del frontend
  }
});

// 3. Obtener notificaciones del alumno (Lista vacía temporal)
app.get('/api/notificaciones/alumno/:id', async (req, res) => {
  res.json([]); 
});


// ───────────────────────────────────────────────────────
// RUTAS: SECTOR COORDINADOR - 100% ADAPTADO
// ───────────────────────────────────────────────────────

// 1. Obtener panel consolidado para el Coordinador
app.get('/api/actividades/coordinador', async (req, res) => {
  try {
    // Ajustado a: a.id_actividad, a.id_alumno y u.id_usuario
    const [actividades] = await pool.query(
      `SELECT a.id_actividad AS id, a.id_alumno AS alumnoId, CONCAT(u.nombre, ' ', u.apellido) AS alumnoNombre, 
              DATE_FORMAT(a.fecha, '%Y-%m-%d') as fecha, a.descripcion as 'desc', a.horas, a.estado 
       FROM actividades a
       JOIN usuarios u ON a.id_alumno = u.id_usuario
       ORDER BY a.fecha DESC`
    );

    const [alumnos] = await pool.query('SELECT id_usuario AS id, nombre, apellido, correo, rol FROM usuarios WHERE rol = "alumno"');

    // Ajustado a: a.id_alumno, u.id_usuario y a.id_actividad
    const [historial] = await pool.query(
      `SELECT CONCAT(u.nombre, ' ', u.apellido) AS alumnoNombre, DATE_FORMAT(a.fecha, '%Y-%m-%d') as fecha, 
              a.horas, a.estado AS resultado, 'Validación de horas' AS observaciones
       FROM actividades a
       JOIN usuarios u ON a.id_alumno = u.id_usuario
       WHERE a.estado != 'Pendiente' ORDER BY a.id_actividad DESC LIMIT 20`
    );

    res.json({ actividades, alumnos, historial });
  } catch (error) {
    console.error("Error en panel de coordinador:", error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Evaluar (Aprobar o Rechazar) una actividad desde el Coordinador
app.put('/api/actividades/evaluar', async (req, res) => {
  const { id, estado } = req.body; 
  try {
    // Ajustado a tu columna real: id_actividad
    await pool.query('UPDATE actividades SET estado = ? WHERE id_actividad = ?', [estado, id]);
    res.json({ mensaje: "Actividad evaluada correctamente." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// ───────────────────────────────────────────────────────
// RUTAS: SECTOR COORDINADOR (REVISIONES GLOBALES)
// ───────────────────────────────────────────────────────

// 1. Obtener panel consolidado para el Coordinador
app.get('/api/actividades/coordinador', async (req, res) => {
  try {
    // Vinculado usando id_usuario de tu tabla real
    const [actividades] = await pool.query(
      `SELECT a.id, a.usuario_id AS alumnoId, CONCAT(u.nombre, ' ', u.apellido) AS alumnoNombre, 
              DATE_FORMAT(a.fecha, '%Y-%m-%d') as fecha, a.descripcion as 'desc', a.horas, a.estado 
       FROM actividades a
       JOIN usuarios u ON a.usuario_id = u.id_usuario
       ORDER BY a.fecha DESC`
    );

    // Corregido: id_usuario AS id
    const [alumnos] = await pool.query('SELECT id_usuario AS id, nombre, apellido, correo, rol FROM usuarios WHERE rol = "alumno"');

    // Vinculado usando id_usuario de tu tabla real
    const [historial] = await pool.query(
      `SELECT CONCAT(u.nombre, ' ', u.apellido) AS alumnoNombre, DATE_FORMAT(a.fecha, '%Y-%m-%d') as fecha, 
              a.horas, a.estado AS resultado, 'Validación de horas' AS observaciones
       FROM actividades a
       JOIN usuarios u ON a.usuario_id = u.id_usuario
       WHERE a.estado != 'Pendiente' ORDER BY a.id DESC LIMIT 20`
    );

    res.json({ actividades, alumnos, historial });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Evaluar (Aprobar o  Rechazar) una actividad desde el Coordinador
app.put('/api/actividades/evaluar', async (req, res) => {
  const { id, estado } = req.body; 
  try {
    await pool.query('UPDATE actividades SET estado = ? WHERE id = ?', [estado, id]);
    res.json({ mensaje: "Actividad evaluada correctamente." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ───────────────────────────────────────────────────────
// RUTAS: SECTOR ADMINISTRADOR (USUARIOS Y REPORTES)
// ───────────────────────────────────────────────────────

// 1. Obtener todos los usuarios del sistema
app.get('/api/usuarios', async (req, res) => {
  try {
    // Corregido: id_usuario AS id, activo AS activo
    const [rows] = await pool.query('SELECT id_usuario AS id, nombre, apellido, correo, rol, activo FROM usuarios');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Registrar un nuevo usuario (¡PANTALLA DE REGISTRO PÚBLICO!)
app.post('/api/usuarios', async (req, res) => {
  const { nombre, apellido, correo, pass, rol } = req.body;
  try {
    // Corregido: Buscar por id_usuario
    const [exist] = await pool.query('SELECT id_usuario FROM usuarios WHERE correo = ?', [correo]);
    if (exist.length > 0) {
      return res.status(400).json({ mensaje: "Ese correo electrónico ya se encuentra registrado." });
    }

    // Corregido: Mapeado estricto a 'contraseña' y 'activo'
    await pool.query(
      'INSERT INTO usuarios (nombre, apellido, correo, contraseña, rol, activo) VALUES (?, ?, ?, ?, ?, 1)',
      [nombre, apellido, correo, pass, rol]
    );
    res.json({ mensaje: "Usuario guardado exitosamente." });
  } catch (error) {
    res.status(500).json({ mensaje: "Error en la base de datos al registrar", error: error.message });
  }
});

// 3. Activar o Desactivar una cuenta de usuario (Toggle)
app.put('/api/usuarios/toggle/:id', async (req, res) => {
  try {
    // Corregido: actualiza 'activo' usando id_usuario
    await pool.query('UPDATE usuarios SET activo = NOT activo WHERE id_usuario = ?', [req.params.id]);
    res.json({ mensaje: "Estado del usuario modificado con éxito." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Reporte global para las vistas analíticas del Administrador
app.get('/api/actividades/admin/global', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT usuario_id AS alumnoId, horas, estado FROM actividades`
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ───────────────────────────────────────────────────────
// APERTURA DEL PUERTO DE ESCUCHA
// ───────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend de SocialSys corriendo en http://localhost:${PORT}`);
});