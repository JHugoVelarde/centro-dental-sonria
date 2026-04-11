// 1. INICIALIZAR SUPABASE
const supabaseUrl = 'https://vvylmgelnahbxjhesqnk.supabase.co'; 
const supabaseKey = 'sb_publishable_niqZ0JmPuL4bsjin_arQ6w_32UPm8VT'; // Pega tu llave COMPLETA aquí
const clienteSupabase = window.supabase.createClient(supabaseUrl, supabaseKey);

// 2. REFERENCIAS HTML
const adminAuth = document.getElementById('admin-auth');
const adminPanel = document.getElementById('admin-panel');
const btnLogin = document.getElementById('btn-admin-login');
const btnLogout = document.getElementById('btn-admin-logout');
const errorMsg = document.getElementById('admin-error');
const tablaCitas = document.getElementById('tabla-citas');

// 3. COMPROBAR SESIÓN
async function verificarSesion() {
    const { data: { user } } = await clienteSupabase.auth.getUser();
    if (user) {
        mostrarPanel();
        cargarCitas();
    } else {
        mostrarLogin();
    }
}

function mostrarPanel() {
    adminAuth.style.display = 'none';
    adminPanel.style.display = 'block';
}

function mostrarLogin() {
    adminAuth.style.display = 'block';
    adminPanel.style.display = 'none';
}

// 4. INICIAR SESIÓN
btnLogin.addEventListener('click', async () => {
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;

    if (!email || !password) return;

    btnLogin.textContent = "Cargando...";
    errorMsg.textContent = "";

    const { error } = await clienteSupabase.auth.signInWithPassword({ email, password });

    if (error) {
        errorMsg.textContent = "Acceso denegado. Verifica tus credenciales.";
        btnLogin.textContent = "Entrar al Sistema";
    } else {
        mostrarPanel();
        cargarCitas();
    }
});

// 5. CERRAR SESIÓN
btnLogout.addEventListener('click', async () => {
    await clienteSupabase.auth.signOut();
    document.getElementById('admin-email').value = '';
    document.getElementById('admin-password').value = '';
    mostrarLogin();
});

// 6. CARGAR CITAS DESDE LA BASE DE DATOS
async function cargarCitas() {
    // Ponemos colspan="7" porque ahora tenemos 7 columnas en el HTML
    tablaCitas.innerHTML = '<tr><td colspan="7" style="text-align: center;">Cargando citas...</td></tr>';

    // Pedimos las citas ordenadas por fecha y hora
    const { data: citas, error } = await clienteSupabase
        .from('citas')
        .select('*')
        .order('fecha', { ascending: true })
        .order('hora', { ascending: true });

    if (error) {
        console.error("Error al cargar citas:", error);
        tablaCitas.innerHTML = '<tr><td colspan="7" style="text-align: center; color: red;">Error al cargar las citas. Verifica los permisos.</td></tr>';
        return;
    }

    if (!citas || citas.length === 0) {
        tablaCitas.innerHTML = '<tr><td colspan="7" style="text-align: center;">No hay citas agendadas aún.</td></tr>';
        return;
    }

    // Limpiamos la tabla y dibujamos las filas
    tablaCitas.innerHTML = '';
    
    citas.forEach(cita => {
        const fila = document.createElement('tr');
        
        // Formateamos la fecha a Día/Mes/Año (con protección por si viene vacía)
        const fechaFormateada = cita.fecha ? cita.fecha.split('-').reverse().join('/') : 'Fecha no definida';

        // Lógica para los colores y botones de acción
        let botonAccion = '';
        let colorBadge = '#ffc107'; // Por defecto amarillo (pendiente)
        let colorTexto = '#000';
        
        if (cita.estado === 'completado') {
            colorBadge = '#28a745'; // Verde
            colorTexto = '#fff';
        } else if (cita.estado === 'cancelada') {
            colorBadge = '#dc3545'; // Rojo
            colorTexto = '#fff';
        }

        // Si la cita está pendiente, mostramos AMBOS botones
        if (cita.estado === 'pendiente') {
            botonAccion = `
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <button onclick="cambiarEstado('${cita.id}', 'completado')" style="background-color: #28a745; color: white; border: none; padding: 6px 10px; border-radius: 5px; cursor: pointer; font-weight: bold; font-size: 12px;">✔ Completar</button>
                    <button onclick="cambiarEstado('${cita.id}', 'cancelada')" style="background-color: #dc3545; color: white; border: none; padding: 6px 10px; border-radius: 5px; cursor: pointer; font-weight: bold; font-size: 12px;">✖ Cancelar</button>
                </div>
            `;
        } else {
            botonAccion = `<span style="color: #888; font-size: 12px; font-style: italic;">Sin acciones</span>`;
        }

        // Armamos la fila con sus 7 columnas
        fila.innerHTML = `
            <td><strong>${fechaFormateada}</strong></td>
            <td>${cita.hora || '--:--'}</td>
            <td>${cita.nombre_paciente || 'Sin nombre'}</td>
            <td><a href="https://wa.me/${cita.telefono}" target="_blank" style="color: #25D366; text-decoration: none; font-weight: bold;">💬 ${cita.telefono || ''}</a></td>
            <td>${cita.motivo_consulta || '-'}</td>
            <td><span class="badge" style="background-color: ${colorBadge}; color: ${colorTexto};">${(cita.estado || 'pendiente').toUpperCase()}</span></td>
            <td>${botonAccion}</td>
        `;
        
        // Añadimos la fila a la tabla
        tablaCitas.appendChild(fila);
    });
}

// 7. FUNCIÓN PARA CAMBIAR EL ESTADO DE LA CITA
window.cambiarEstado = async function(idCita, nuevoEstado) {
    // Definimos el mensaje según la acción
    let mensaje = nuevoEstado === 'completado' 
        ? '¿Estás seguro de marcar esta cita como completada?'
        : '¿Estás seguro de CANCELAR esta cita? La hora volverá a estar disponible para otros pacientes.';
        
    // Preguntamos al doctor
    if (!confirm(mensaje)) return;

    // Actualizamos en Supabase
    const { error } = await clienteSupabase
        .from('citas')
        .update({ estado: nuevoEstado })
        .eq('id', idCita);

    if (error) {
        alert("Error al actualizar la cita: " + error.message);
    } else {
        // Recargamos la tabla para ver los cambios
        cargarCitas();
    }
};

// 8. LÓGICA PARA OCULTAR EL MENÚ AL HACER SCROLL (Smart Header)
let ultimoScroll = 0;
const header = document.querySelector('.main-header');

window.addEventListener('scroll', () => {
    // Obtenemos la posición actual del scroll
    let scrollActual = window.pageYOffset || document.documentElement.scrollTop;
    
    // Si bajamos más de 50px, ocultamos el menú
    if (scrollActual > ultimoScroll && scrollActual > 50) {
        header.classList.add('header-oculto');
    } 
    // Si subimos, lo volvemos a mostrar
    else {
        header.classList.remove('header-oculto');
    }
    
    // Guardamos la posición actual para la siguiente evaluación
    ultimoScroll = scrollActual <= 0 ? 0 : scrollActual; // Evita rebotes negativos en celulares
});

// Arrancar
verificarSesion();

