/* ═══════════════════════════════════════════════════════
   java.js · SocialSys
   CBTis No. 171 "Mariano Abasolo"
   Desarrollado por: Banda Galicia & Granados Manriquez
═══════════════════════════════════════════════════════ */

/* ─────────────────────────────────────────
   SECCIÓN 1: ESTADO GLOBAL Y CONFIGURACIÓN
───────────────────────────────────────── */
const API_URL = 'http://localhost:3000'; // Dirección de tu backend Node.js

var config = {
  horasMeta:    480,
  institucion:  'CBTis No. 171 "Mariano Abasolo"'
};

var usuarioActual = null;
var actividades   = [];
var validaciones  = [];
var usuarios      = [];
var periodos      = [];
var notifAlumno   = [];
var notifCoord    = [];
var actividadId   = 0;


/* ─────────────────────────────────────────
   SECCIÓN 2: INICIO — espera a que cargue el HTML
───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function () {

  /* Login */
  document.getElementById('form-login')
    .addEventListener('submit', iniciarSesion);

  document.getElementById('btn-ojo')
    .addEventListener('click', togglePass);

  /* Cerrar sesión */
  document.getElementById('btn-salir-alumno')
    .addEventListener('click', cerrarSesion);
  document.getElementById('btn-salir-coord')
    .addEventListener('click', cerrarSesion);
  document.getElementById('btn-salir-admin')
    .addEventListener('click', cerrarSesion);

  /* Navegación de secciones internas (paneles) */
   setupNavegacion();

  /* Formularios de registro */
  document.getElementById('form-actividad')
    .addEventListener('submit', registrarActividad);

  document.getElementById('form-usuario')
    .addEventListener('submit', crearUsuario);

  document.getElementById('form-periodo')
    .addEventListener('submit', crearPeriodo);

  /* Configuración del Admin */
  document.getElementById('btn-guardar-config')
    .addEventListener('click', guardarConfig);
});


/* ─────────────────────────────────────────
   SECCIÓN 3: AUTENTICACIÓN (LOGIN REAl CON FETCH)
───────────────────────────────────────── */
async function iniciarSesion(e) {
  e.preventDefault();

  var correo = document.getElementById('correo').value.trim();
  var pass   = document.getElementById('contrasena').value.trim();
  var rol    = document.getElementById('rol').value;
  var err    = document.getElementById('login-error');

  if (!correo || !pass || !rol) {
    err.textContent = 'Por favor completa todos los campos.';
    return;
  }

  err.textContent = 'Verificando credenciales...';

  try {
    // Petición POST al backend de Node.js
    const respuesta = await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, pass, rol })
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      err.textContent = datos.mensaje || 'Error al iniciar sesión.';
      return;
    }

    err.textContent = '';
    // Guardamos los datos devueltos por MySQL
    usuarioActual = datos.usuario; 
    localStorage.setItem('usuarioLogueado', JSON.stringify(usuarioActual));

    /* Ocultar pantalla de Login y mostrar Panel del Rol */
    document.getElementById('pantalla-login').classList.add('oculto');
    document.getElementById('pantalla-login').classList.add('oculto');

    if (rol === "alumno") {
        document.getElementById("pantalla-alumno").classList.remove("oculto");
    }
    
    if (rol === "coordinador") {
        document.getElementById("pantalla-coordinador").classList.remove("oculto");
    }
    
    if (rol === "admin") {
        document.getElementById("pantalla-administrador").classList.remove("oculto");
    }
    /* Cargar datos reales según el rol desde la Base de Datos */
    if (rol === 'alumno') {
      document.getElementById('nombre-alumno').textContent = usuarioActual.nombre;
      await cargarDatosAlumno();
    }
    if (rol === 'coordinador') {
      await cargarDatosCoordinador();
    }
    if (rol === 'admin') {
      await cargarDatosAdministrador();
    }

  } catch (error) {
    console.error(error);
    err.textContent = '❌ No se pudo conectar con el servidor backend.';
  }
}

function togglePass() {
  var input = document.getElementById('contrasena');
  var btn   = document.getElementById('btn-ojo');
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🔒';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

function cerrarSesion() {
  localStorage.removeItem('usuarioLogueado');
  usuarioActual = null;
  
  document.getElementById('pantalla-alumno').classList.add('oculto');
  document.getElementById('pantalla-coordinador').classList.add('oculto');
  document.getElementById('pantalla-administrador').classList.add('oculto');
  
  document.getElementById('correo').value = '';
  document.getElementById('contrasena').value = '';
  document.getElementById('rol').selectedIndex = 0;
  
  document.getElementById('pantalla-login').classList.remove('oculto');
}


/* ─────────────────────────────────────────
   SECCIÓN 4: NAVEGACIÓN DE PANELES (TABS)
───────────────────────────────────────── */
function setupNavegacion() {

  document.querySelectorAll(".btn-acc[data-sec]").forEach(btn => {

      btn.onclick = function () {

          const destino = this.dataset.sec;

          // Ocultar todas las secciones
          document.querySelectorAll(".seccion").forEach(sec => {
              sec.classList.remove("visible");
          });

          // Mostrar la seleccionada
          const panel = document.getElementById(destino);

          if(panel){
              panel.classList.add("visible");
          }

          // ===== ALUMNO =====
          if(destino === "a-lista"){
              actualizarTablaAlumno();
          }

          // ===== COORDINADOR =====
          if(destino === "c-pendientes-sec"){
            cargarPendientes();
        }
        
        if(destino === "c-historial"){
            cargarHistorial();
        }
        
        if(destino === "c-reportes"){
            cargarReportes();
        }
      };

  });

  document.querySelectorAll(".btn-acc[data-hide]").forEach(btn => {

      btn.onclick = function(){

          const panel = document.getElementById(this.dataset.hide);

          if(panel){
              panel.classList.remove("visible");
          }

      };

  });

}

 

function mostrar(id){
  const el=document.getElementById(id);
  if(el){
      el.classList.add("visible");
  }
}

function ocultar(id){
  const el=document.getElementById(id);
  if(el){
      el.classList.remove("visible");
  }
}


/* ─────────────────────────────────────────
   SECCIÓN 5: SECTOR ALUMNO (MYSQL CON FETCH)
───────────────────────────────────────── */
async function cargarDatosAlumno() {
  try {
    // 1. Cargar Actividades desde MySQL
    const resAct = await fetch(`${API_URL}/api/actividades/alumno/${usuarioActual.id}`);
    actividades = await resAct.json();
    
    // 2. Cargar Notificaciones desde MySQL
    //const resNotif = await fetch(`${API_URL}/api/notificaciones/alumno/${usuarioActual.id}`);
    //notifAlumno = await resNotif.json();

    // Invocar tus funciones de renderizado visual
    actualizarResumenAlumno();
    actualizarTablaAlumno();
    //renderizarNotifAlumno();
  } catch (err) {
    console.error("Error al sincronizar datos del alumno:", err);
  }
}

// CORREGIDO: Función unificada con los IDs correctos correspondientes a tu index.html
async function registrarActividad(e) {
  e.preventDefault();

  // Capturamos usando los IDs reales de tu index.html
  var fecha = document.getElementById('a-fecha').value;
  var desc  = document.getElementById('a-desc').value.trim();
  var horas = parseFloat(document.getElementById('a-horas').value);
  var err   = document.getElementById('a-err');

  if (!usuarioActual || !usuarioActual.id) {
    alert("Error: No se detectó ninguna sesión activa de alumno. Vuelve a iniciar sesión.");
    return;
  }

  if (!fecha || !desc || isNaN(horas) || horas <= 0) {
    err.textContent = 'Completa todos los campos correctamente.';
    return;
  }

  err.textContent = 'Guardando en MySQL...';

  try {
    const respuesta = await fetch(`${API_URL}/api/actividades`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usuario_id: usuarioActual.id,
        fecha: fecha,
        descripcion: desc,
        horas: horas
      })
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      err.textContent = datos.mensaje || 'Error al procesar la solicitud.';
      return;
    }

    err.textContent = '';
    document.getElementById('form-actividad').reset();

    alert('🎉 ¡Actividad registrada con éxito!');
    await actualizarTablaAlumno();
    
    await cargarDatosAlumno(); // Recarga y actualiza contadores y tablas dinámicamente

    ocultar('a-nueva');
    mostrar('a-lista');
    await actualizarTablaAlumno();

  } catch (error) {
    console.error(error);
    err.textContent = '❌ Error de red al intentar guardar.';
  }
}

function actualizarResumenAlumno() {
  var total     = 0;
  var validadas = 0;
  var pendiente = 0;

  actividades.forEach(function (act) {
    total += parseFloat(act.horas);
    if (act.estado === 'Aprobada')  validadas += parseFloat(act.horas);
    if (act.estado === 'Pendiente') pendiente += parseFloat(act.horas);
  });

  var pct = Math.min(Math.round((validadas / config.horasMeta) * 100), 100);

  document.getElementById('a-total').textContent     = total;
  document.getElementById('a-validadas').textContent = validadas;
  document.getElementById('a-pendientes').textContent = pendiente;
  document.getElementById('a-pct').textContent       = pct + '%';
  document.getElementById('a-pct-texto').textContent = pct + '%';
  document.getElementById('a-barra').style.width     = pct + '%';
  document.getElementById('meta-horas').textContent   = config.horasMeta;
}

function actualizarTablaAlumno() {
  var tbody = document.getElementById('a-tbody');
  if (actividades.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="td-vacio">Aún no tienes actividades registradas.</td></tr>';
    return;
  }

  var html = '';
  actividades.forEach(function (act) {
    var cls = 'badge-pendiente';
    if (act.estado === 'Aprobada') cls = 'badge-completo';
    if (act.estado === 'Rechazada') cls = 'badge-error';

    html += '<tr>' +
      '<td>' + act.fecha + '</td>' +
      '<td>' + act.descripcion + '</td>' +
      '<td>' + act.horas + ' hrs</td>' +
      '<td><span class="badge ' + cls + '">' + act.estado + '</span></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

function renderizarNotifAlumno() {
  var contenedor = document.getElementById('a-notif-lista');
  if (notifAlumno.length === 0) {
    contenedor.innerHTML = '<p class="sin-datos">No tienes notificaciones nuevas.</p>';
    return;
  }
  var html = '';
  notifAlumno.forEach(function (n) {
    html += '<div class="notif-item">' +
      '<p class="notif-txt">' + n.texto + '</p>' +
      '<span class="notif-fecha">' + n.fecha + '</span>' +
      '</div>';
  });
  contenedor.innerHTML = html;
}


/* ─────────────────────────────────────────
   SECCIÓN 6: SECTOR COORDINADOR
───────────────────────────────────────── */
async function cargarDatosCoordinador() {
  try {
    const res = await fetch(`${API_URL}/api/actividades/coordinador`);
    const datos = await res.json();
    
    actividades  = datos.actividades || []; 
    usuarios     = datos.alumnos || [];
    validaciones = datos.historial || [];

    actualizarContadoresCoord();
    actualizarPendientesCoord();
    actualizarHistorial();
    actualizarReportesCoord();
  } catch (err) {
    console.error("Error al sincronizar Coordinador:", err);
  }
}

function actualizarContadoresCoord() {
  var p = 0, a = 0, r = 0;
  actividades.forEach(function (act) {
    if (act.estado === 'Pendiente') p++;
    if (act.estado === 'Aprobada')  a++;
    if (act.estado === 'Rechazada') r++;
  });

  document.getElementById('c-pendientes').textContent = p;
  document.getElementById('c-aprobadas').textContent  = a;
  document.getElementById('c-rechazadas').textContent = r;
  document.getElementById('c-alumnos').textContent    = usuarios.filter(u => u.rol === 'alumno').length;
}

function actualizarPendientesCoord() {
  var tbody = document.getElementById('c-tbody-pend');
  var pendientes = actividades.filter(function (act) { return act.estado === 'Pendiente'; });

  if (pendientes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="td-vacio">No hay actividades pendientes.</td></tr>';
    return;
  }

  var html = '';
  pendientes.forEach(function (act) {
    html += '<tr>' +
      '<td><strong>' + act.alumnoNombre + '</strong></td>' +
      '<td>' + act.fecha + '</td>' +
      '<td>' + act.descripcion + '</td>' +
      '<td>' + act.horas + ' hrs</td>' +
      '<td>' +
        '<div style="display:flex; gap:6px;">' +
          '<button class="btn-acc" style="padding:4px 8px; font-size:12px;" onclick="evaluarActividad(' + act.id + ', \'Aprobada\')">✓</button>' +
          '<button class="btn-acc error" style="padding:4px 8px; font-size:12px;" onclick="evaluarActividad(' + act.id + ', \'Rechazada\')">✗</button>' +
        '</div>' +
      '</td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

async function evaluarActividad(id, nuevoEstado) {
  var obs = prompt('Observaciones (Opcional):') || '';
  
  try {
    const res = await fetch(`${API_URL}/api/actividades/evaluar`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, estado: nuevoEstado, observaciones: obs })
    });

    if (res.ok) {
      alert('Actividad evaluada con éxito.');
      await cargarDatosCoordinador(); 
    }
  } catch (err) {
    console.error(err);
  }
}

function actualizarHistorial() {
  var tbody = document.getElementById('c-tbody-hist');
  if (validaciones.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="td-vacio">Sin registros aún.</td></tr>';
    return;
  }
  var html = '';
  validaciones.forEach(function (v) {
    var badge = v.resultado === 'Aprobada' ? 'badge-completo' : 'badge-error';
    html += '<tr>' +
      '<td>' + v.alumnoNombre + '</td>' +
      '<td>' + v.fecha + '</td>' +
      '<td>' + v.horas + ' hrs</td>' +
      '<td><span class="badge ' + badge + '">' + v.resultado + '</span></td>' +
      '<td><small>' + (v.observaciones || '—') + '</small></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

function actualizarReportesCoord() {
  var tbody = document.getElementById('c-tbody-rep');
  var alumnos = usuarios.filter(function (u) { return u.rol === 'alumno'; });

  if (alumnos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="td-vacio">Sin datos disponibles.</td></tr>';
    return;
  }

  var html = '';
  alumnos.forEach(function (alum) {
    var validadas = 0;
    actividades.forEach(function (a) {
      if (a.alumnoId === alum.id && a.estado === 'Aprobada') {
        validadas += parseFloat(a.horas);
      }
    });

    var pct    = Math.min(Math.round((validadas / config.horasMeta) * 100), 100);
    var est    = pct >= 100 ? 'Completo' : 'En curso';
    var bCls   = pct >= 100 ? 'badge-completo' : 'badge-en-curso';

    html += '<tr>' +
      '<td>' + alum.nombre + ' ' + alum.apellido + '</td>' +
      '<td>' + validadas + ' / ' + config.horasMeta + ' hrs</td>' +
      '<td>' + pct + '%</td>' +
      '<td><span class="badge ' + bCls + '">' + est + '</span></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}


/* ─────────────────────────────────────────
   SECCIÓN 7: SECTOR ADMINISTRADOR (MYSQL)
───────────────────────────────────────── */
async function cargarDatosAdministrador() {
  try {
    const resUsers = await fetch(`${API_URL}/api/usuarios`);
    usuarios = await resUsers.json();
    
    const resReportes = await fetch(`${API_URL}/api/actividades/admin/global`);
    actividades = await resReportes.json();

    actualizarContadoresAdmin();
    actualizarTablaUsuarios();
    actualizarTablaAdmin();
  } catch (err) {
    console.error("Error al sincronizar datos del admin:", err);
  }
}

function actualizarContadoresAdmin() {
  document.getElementById('ad-usuarios').textContent = usuarios.length;
  document.getElementById('ad-alumnos').textContent  = usuarios.filter(u => u.rol === 'alumno').length;
  document.getElementById('ad-coords').textContent   = usuarios.filter(u => u.rol === 'coordinador').length;
  document.getElementById('ad-periodo').textContent  = periodos.length > 0 ? periodos[periodos.length - 1].nombre : 'Ninguno activo';
}

async function crearUsuario(e) {
  e.preventDefault();

  var nombre   = document.getElementById('u-nombre').value.trim();
  var apellido = document.getElementById('u-apellido').value.trim();
  var correo   = document.getElementById('u-correo').value.trim();
  var pass     = document.getElementById('u-pass').value.trim();
  var rol      = document.getElementById('u-rol').value;
  var err      = document.getElementById('u-err');

  if (!nombre || !apellido || !correo || !pass || !rol) {
    err.textContent = 'Completa todos los campos.';
    return;
  }

  try {
    const respuesta = await fetch(`${API_URL}/api/usuarios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, apellido, correo, pass, rol })
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      err.textContent = datos.mensaje || 'Error al registrar.';
      return;
    }

    err.textContent = '';
    document.getElementById('form-usuario').reset();
    alert('Usuario creado exitosamente en MySQL.');
    
    await cargarDatosAdministrador(); 

  } catch (error) {
    console.error(error);
    err.textContent = '❌ Error al comunicarse con el backend.';
  }
}

function actualizarTablaUsuarios() {
  var tbody = document.getElementById('ad-tbody-users');
  if (usuarios.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="td-vacio">No hay usuarios registrados.</td></tr>';
    return;
  }
  var html = '';
  usuarios.forEach(function (u) {
    var badgeCls = u.activo ? 'badge-en-curso' : 'badge-error';
    var txtEst   = u.activo ? 'Activo' : 'Inactivo';
    var btnTxt   = u.activo ? 'Desactivar' : 'Activar';

    html += '<tr>' +
      '<td>' + u.nombre + ' ' + u.apellido + '</td>' +
      '<td>' + u.correo + '</td>' +
      '<td><span style="text-transform:capitalize;">' + u.rol + '</span></td>' +
      '<td><span class="badge ' + badgeCls + '">' + txtEst + '</span></td>' +
      '<td><button class="btn-acc secundario" style="padding:4px 8px; font-size:11px;" onclick="toggleEstadoUsuario(' + u.id + ')">' + btnTxt + '</button></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

async function toggleEstadoUsuario(id) {
  try {
    const res = await fetch(`${API_URL}/api/usuarios/toggle/${id}`, { method: 'PUT' });
    if (res.ok) {
      await cargarDatosAdministrador();
    }
  } catch (err) {
    console.error(err);
  }
}

function crearPeriodo(e) {
  e.preventDefault();
  var nombre = document.getElementById('p-nombre').value.trim();
  var inicio = document.getElementById('p-inicio').value;
  var fin    = document.getElementById('p-fin').value;

  periodos.push({ nombre: nombre, inicio: inicio, fin: fin });
  document.getElementById('form-periodo').reset();
  actualizarContadoresAdmin();
  actualizarTablaPeriodos();
}

function actualizarTablaPeriodos() {
  var tbody = document.getElementById('ad-tbody-periodos');
  if (periodos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="td-vacio">No hay periodos registrados.</td></tr>';
    return;
  }
  var html = '';
  periodos.forEach(function (p, idx) {
    var est = idx === periodos.length - 1 ? 'Vigente' : 'Concluido';
    var cls = idx === periodos.length - 1 ? 'badge-en-curso' : 'badge-pendiente';
    html += '<tr>' +
      '<td>' + p.nombre + '</td>' +
      '<td>' + p.inicio + '</td>' +
      '<td>' + p.fin + '</td>' +
      '<td><span class="badge ' + cls + '">' + est + '</span></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

function actualizarTablaAdmin() {
  var tbody = document.getElementById('ad-tbody-rep');
  var alumnos = usuarios.filter(function (u) { return u.rol === 'alumno'; });

  if (alumnos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="td-vacio">Sin datos disponibles.</td></tr>';
    return;
  }

  var html = '';
  alumnos.forEach(function (alum) {
    var validadas = 0;
    actividades.forEach(function (a) {
      if (a.alumnoId === alum.id && a.estado === 'Aprobada') {
        validadas += parseFloat(a.horas);
      }
    });

    var pct      = Math.min(Math.round((validadas / config.horasMeta) * 100), 100);
    var estado   = pct >= 100 ? 'Completo' : 'En curso';
    var badgeCls = pct >= 100 ? 'badge-completo' : 'badge-en-curso';

    html += '<tr>' +
      '<td>' + alum.nombre + ' ' + alum.apellido + '</td>' +
      '<td>' + validadas + ' / ' + config.horasMeta + ' hrs</td>' +
      '<td>' + pct + '%</td>' +
      '<td><span class="badge ' + badgeCls + '">' + estado + '</span></td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

function guardarConfig() {
  var horas = parseInt(document.getElementById('cfg-horas').value);
  var inst  = document.getElementById('cfg-inst').value.trim();
  var ok    = document.getElementById('cfg-ok');

  if (!horas || horas < 1 || !inst) {
    ok.style.color  = '#9B1C1C';
    ok.textContent  = 'Completa todos los campos.';
    return;
  }

  config.horasMeta   = horas;
  config.institucion = inst;

  ok.style.color = '#1C64F2';
  ok.textContent = 'Configuración guardada de forma temporal.';

  if (usuarioActual && usuarioActual.rol === 'alumno') {
    actualizarResumenAlumno();
  }
}

// ───────────────────────────────────────────────────────
// CONTROLES DE INTERCAMBIO DE VISTAS (LOGIN / REGISTRO)
// ───────────────────────────────────────────────────────
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const linkIrARegistro = document.getElementById('link-ir-a-registro');
const linkIrALogin = document.getElementById('link-ir-a-login');

linkIrARegistro.addEventListener('click', (e) => {
    e.preventDefault();
    formLogin.style.display = 'none';
    formRegistro.style.display = 'block';
    document.getElementById('login-error').innerText = ''; 
});

linkIrALogin.addEventListener('click', (e) => {
    e.preventDefault();
    formRegistro.style.display = 'none';
    formLogin.style.display = 'block';
    document.getElementById('mensaje-registro').innerText = ''; 
});


// ───────────────────────────────────────────────────────
// ENVÍO DEL REGISTRO A LA BASE DE DATOS (NODE.JS)
// ───────────────────────────────────────────────────────
formRegistro.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nombre = document.getElementById('reg-nombre').value;
    const apellido = document.getElementById('reg-apellido').value;
    const correo = document.getElementById('reg-correo').value;
    const pass = document.getElementById('reg-pass').value;
    const rol = document.getElementById('reg-rol').value;
    const txtMensaje = document.getElementById('mensaje-registro');
    
    txtMensaje.style.color = '#666';
    txtMensaje.innerText = "Guardando en la base de datos...";

    try {
        const respuesta = await fetch(`${API_URL}/api/usuarios`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, apellido, correo, pass, rol })
        });

        const resultado = await respuesta.json();

        if (respuesta.ok) {
            txtMensaje.style.color = 'green';
            txtMensaje.innerText = "¡Usuario registrado con éxito! Redirigiendo...";
            
            formRegistro.reset(); 
            
            setTimeout(() => {
                formRegistro.style.display = 'none';
                formLogin.style.display = 'block';
                txtMensaje.innerText = "";
            }, 2000);
        } else {
            txtMensaje.style.color = 'red';
            txtMensaje.innerText = resultado.mensaje || "Error al registrar.";
        }
    } catch (error) {
        txtMensaje.style.color = 'red';
        txtMensaje.innerText = "Error: El servidor backend está apagado.";
        console.error("Error en registro:", error);
    }
});
async function actualizarTablaAlumno() {

  try {

      const respuesta = await fetch(`${API_URL}/api/actividades/alumno/${usuarioActual.id}`);

      const actividades = await respuesta.json();

      const tabla = document.getElementById("tabla-actividades");

      tabla.innerHTML = "";

      if (actividades.length === 0) {

          tabla.innerHTML = `
              <tr>
                  <td colspan="4">No hay actividades registradas.</td>
              </tr>
          `;

          return;
      }

      actividades.forEach(act => {

          tabla.innerHTML += `
              <tr>
                  <td>${act.fecha.substring(0,10)}</td>
                  <td>${act.descripcion}</td>
                  <td>${act.horas}</td>
                  <td>${act.estado}</td>
              </tr>
          `;

      });

  } catch (error) {

      console.error(error);

  }

}
async function actualizarTablaAlumno() {

  try {

      const respuesta = await fetch(
          `${API_URL}/api/actividades/alumno/${usuarioActual.id}`
      );

      const actividades = await respuesta.json();

      const tbody = document.getElementById("a-tbody");

      tbody.innerHTML = "";

      if (actividades.length === 0) {

          tbody.innerHTML = `
              <tr>
                  <td colspan="4" class="td-vacio">
                      Aún no tienes actividades registradas.
                  </td>
              </tr>
          `;

          return;
      }

      actividades.forEach(act => {

          tbody.innerHTML += `
              <tr>
                  <td>${act.fecha.substring(0,10)}</td>
                  <td>${act.descripcion}</td>
                  <td>${act.horas}</td>
                  <td>${act.estado}</td>
              </tr>
          `;

      });

  } catch(err){

      console.error(err);

  }

}
async function cargarPendientes(){

  const respuesta=await fetch(`${API_URL}/api/actividades/pendientes`);

  const datos=await respuesta.json();

  const tbody=document.getElementById("c-tbody-pend");

  tbody.innerHTML="";

  if(datos.length===0){

      tbody.innerHTML=`
      <tr>
          <td colspan="5">
              No hay actividades pendientes.
          </td>
      </tr>`;

      return;
  }

  datos.forEach(act=>{

      tbody.innerHTML+=`

      <tr>

          <td>${act.nombre} ${act.apellido}</td>

          <td>${act.fecha.substring(0,10)}</td>

          <td>${act.descripcion}</td>

          <td>${act.horas}</td>

          <td>

              <button
                  onclick="aprobarActividad(${act.id_actividad})"
                  class="btn-acc">
                  ✔ Aprobar
              </button>

              <button
                  onclick="rechazarActividad(${act.id_actividad})"
                  class="btn-acc secundario">
                  ✖ Rechazar
              </button>

          </td>

      </tr>

      `;

  });

}
async function aprobarActividad(id){

  await fetch(`${API_URL}/api/actividades/aprobar/${id}`,{
      method:"PUT"
  });

  cargarPendientes();

}
async function rechazarActividad(id){

  await fetch(`${API_URL}/api/actividades/rechazar/${id}`,{
      method:"PUT"
  });

  cargarPendientes();

}
async function cargarPendientes(){

  const respuesta=await fetch(`${API_URL}/api/actividades/pendientes`);

  const datos=await respuesta.json();

  const tbody=document.getElementById("c-tbody-pend");

  tbody.innerHTML="";

  if(datos.length===0){

      tbody.innerHTML=`
      <tr>
          <td colspan="5">
              No hay actividades pendientes.
          </td>
      </tr>`;

      return;
  }

  datos.forEach(act=>{

      tbody.innerHTML+=`

      <tr>

          <td>${act.nombre} ${act.apellido}</td>

          <td>${act.fecha.substring(0,10)}</td>

          <td>${act.descripcion}</td>

          <td>${act.horas}</td>

          <td>

              <button
                  onclick="aprobarActividad(${act.id_actividad})"
                  class="btn-acc">
                  ✔ Aprobar
              </button>

              <button
                  onclick="rechazarActividad(${act.id_actividad})"
                  class="btn-acc secundario">
                  ✖ Rechazar
              </button>

          </td>

      </tr>

      `;

  });

}
async function aprobarActividad(id){

  const r=await fetch(`${API_URL}/api/actividades/aprobar/${id}`,{
      method:"PUT"
  });

  const d=await r.json();

  alert(d.mensaje);

  cargarPendientes();

}
async function rechazarActividad(id){

  const r=await fetch(`${API_URL}/api/actividades/rechazar/${id}`,{
      method:"PUT"
  });

  const d=await r.json();

  alert(d.mensaje);

  cargarPendientes();

}
async function cargarHistorial() {

  try {

    console.log("Entró a cargarHistorial");

    const respuesta = await fetch(`${API_URL}/api/actividades/historial`);
    
    const datos = await respuesta.json();
    
    console.log(datos);

      const tbody = document.getElementById("c-tbody-hist");

      tbody.innerHTML = "";

      datos.forEach(act => {

          let fecha = new Date(act.fecha);

          let fechaTexto =
              fecha.getDate().toString().padStart(2,'0') + "/" +
              (fecha.getMonth()+1).toString().padStart(2,'0') + "/" +
              fecha.getFullYear();

          tbody.innerHTML += `
              <tr>
                  <td>${act.nombre} ${act.apellido}</td>
                  <td>${fechaTexto}</td>
                  <td>${act.horas}</td>
                  <td>${act.estado}</td>
                  <td>${act.descripcion}</td>
              </tr>
          `;

      });

      if(datos.length===0){

          tbody.innerHTML=`
              <tr>
                  <td colspan="5">
                      No existen registros.
                  </td>
              </tr>
          `;

      }

  } catch(error){

      console.error(error);

  }

}
async function cargarReportes(){

  const respuesta=await fetch(`${API_URL}/api/actividades/reportes`);

  const datos=await respuesta.json();

  const tbody=document.getElementById("c-tbody-rep");

  tbody.innerHTML="";

  if(datos.length===0){

      tbody.innerHTML=`
      <tr>
          <td colspan="4">
              No existen alumnos.
          </td>
      </tr>`;

      return;

  }

  datos.forEach(alumno=>{

      const porcentaje=((alumno.horas/480)*100).toFixed(1);

      const estado=
          alumno.horas>=480
          ? "Completado"
          : "En proceso";

      tbody.innerHTML+=`

      <tr>

          <td>${alumno.nombre} ${alumno.apellido}</td>

          <td>${alumno.horas}</td>

          <td>${porcentaje}%</td>

          <td>${estado}</td>

      </tr>

      `;

  });

}