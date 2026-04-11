// 1. INICIALIZAR SUPABASE
const supabaseUrl = 'https://vvylmgelnahbxjhesqnk.supabase.co'; 
const supabaseKey = 'sb_publishable_niqZ0JmPuL4bsjin_arQ6w_32UPm8VT';
const clienteSupabase = window.supabase.createClient(supabaseUrl, supabaseKey);

// 2. REFERENCIAS A LOS ELEMENTOS DEL HTML
const authSection = document.getElementById('auth-section');
const bookingSection = document.getElementById('booking-section');
const btnLogin = document.getElementById('btn-login');
const btnLogout = document.getElementById('btn-logout');
const btnAgendar = document.getElementById('btn-agendar');
const mensajeSistema = document.getElementById('mensaje-sistema');
const formFields = document.getElementById('form-fields');
const successMessage = document.getElementById('success-message');

let usuarioActual = null;

// 3. COMPROBAR SI YA HAY SESIÓN INICIADA
async function verificarSesion() {
    const { data: { user } } = await clienteSupabase.auth.getUser();
    if (user) {
        usuarioActual = user;
        mostrarFormularioReserva();
    } else {
        mostrarFormularioLogin();
    }
}

function mostrarFormularioReserva() {
    authSection.style.display = 'none';
    bookingSection.style.display = 'block';
}

function mostrarFormularioLogin() {
    authSection.style.display = 'block';
    bookingSection.style.display = 'none';
}

// 4. LÓGICA DE REGISTRO / LOGIN
btnLogin.addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
        alert("Por favor, ingresa correo y contraseña.");
        return;
    }

    btnLogin.textContent = "Cargando...";

    // Intenta iniciar sesión
    let { data, error } = await clienteSupabase.auth.signInWithPassword({ email, password });

    // Si hay error (ej. usuario no existe), intenta registrarlo automáticamente
    if (error) {
        const res = await clienteSupabase.auth.signUp({ email, password });
        data = res.data;
        error = res.error;
    }

    if (error) {
        alert("Error: " + error.message);
        btnLogin.textContent = "Entrar / Registrarse";
    } else {
        usuarioActual = data.user;
        mostrarFormularioReserva();
    }
});

// 5. LÓGICA PARA CERRAR SESIÓN
btnLogout.addEventListener('click', async () => {
    await clienteSupabase.auth.signOut();
    usuarioActual = null;
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';
    mostrarFormularioLogin();
});

// 6. LÓGICA PARA CARGAR HORAS DISPONIBLES
const inputFecha = document.getElementById('fecha');
const selectHora = document.getElementById('hora');

// Todas las horas posibles en tu clínica
const horasTotales = [
    '09:00', '10:00', '11:00', '12:00', '13:00', 
    '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
];

inputFecha.addEventListener('change', async () => {
    const fechaSeleccionada = inputFecha.value;
    
    if (!fechaSeleccionada) {
        selectHora.innerHTML = '<option value="" disabled selected>Primero selecciona una fecha...</option>';
        selectHora.disabled = true;
        return;
    }

    // Mientras carga, mostramos un mensaje
    selectHora.innerHTML = '<option value="" disabled selected>Buscando horas libres...</option>';
    selectHora.disabled = true;

    // Llamamos a nuestra función segura en Supabase
    const { data, error } = await clienteSupabase.rpc('obtener_horas_ocupadas', { p_fecha: fechaSeleccionada });

    if (error) {
        console.error("Error obteniendo horas:", error);
        selectHora.innerHTML = '<option value="" disabled selected>Error al cargar horas</option>';
        return;
    }

    // Extraemos las horas que ya están ocupadas
    const horasOcupadas = data.map(fila => fila.hora_ocupada);

    // Filtramos para dejar solo las que NO están ocupadas
    const horasDisponibles = horasTotales.filter(hora => !horasOcupadas.includes(hora));

    // Rellenamos el desplegable
    selectHora.innerHTML = '<option value="" disabled selected>Selecciona una hora...</option>';
    
    if (horasDisponibles.length === 0) {
        selectHora.innerHTML = '<option value="" disabled selected>No hay turnos para este día</option>';
    } else {
        horasDisponibles.forEach(hora => {
            const opcion = document.createElement('option');
            opcion.value = hora;
            opcion.textContent = hora;
            selectHora.appendChild(opcion);
        });
        selectHora.disabled = false; // Habilitamos el desplegable
    }
});

// 7. LÓGICA PARA GUARDAR LA CITA EN LA BASE DE DATOS (Actualizada)
btnAgendar.addEventListener('click', async () => {
    const nombre = document.getElementById('nombre').value;
    const telefono = document.getElementById('telefono').value;
    const motivo = document.getElementById('motivo').value;
    const fecha = document.getElementById('fecha').value;
    const hora = document.getElementById('hora').value;

    if (!nombre || !telefono || !motivo || !fecha || !hora) {
        mensajeSistema.style.color = "red";
        mensajeSistema.textContent = "Por favor, completa todos los campos.";
        return;
    }

    btnAgendar.textContent = "Guardando...";

    const { error } = await clienteSupabase
        .from('citas')
        .insert([
            {
                paciente_id: usuarioActual.id,
                paciente_email: usuarioActual.email,
                nombre_paciente: nombre,
                telefono: telefono,
                motivo_consulta: motivo,
                fecha: fecha,
                hora: hora,
                estado: 'pendiente'
            }
        ]);

    if (error) {
        mensajeSistema.style.color = "red";
        mensajeSistema.textContent = "Error al agendar: " + error.message;
        btnAgendar.textContent = "Confirmar Cita";
    } else {
        // En lugar de poner un mensaje y limpiar a los 4 segundos, 
        // simplemente ocultamos el formulario y mostramos la ficha de éxito.
        formFields.style.display = 'none';
        successMessage.style.display = 'block';
    }
});

// Arrancar comprobando la sesión
verificarSesion();