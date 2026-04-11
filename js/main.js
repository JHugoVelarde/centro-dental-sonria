// Función para cargar los textos desde el JSON
fetch('textos.json')
    .then(respuesta => respuesta.json()) // Convierte el archivo a datos legibles
    .then(textos => {
        // Busca todas las etiquetas que tengan 'data-key'
        const elementos = document.querySelectorAll('[data-key]');
        
        elementos.forEach(elemento => {
            const clave = elemento.getAttribute('data-key');
            // Si la clave existe en el JSON, inserta el texto
            if (textos[clave]) {
                elemento.innerHTML = textos[clave]; 
            }
        });
    })
    .catch(error => console.error('Error cargando los textos:', error));

document.addEventListener('DOMContentLoaded', () => {

    // 1. FUNCIONALIDAD DEL MENÚ MÓVIL (HAMBURGUESA)
    const menuToggle = document.querySelector('.menu-toggle');
    const mainNav = document.querySelector('.main-nav');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            mainNav.classList.toggle('active');
        });
    }

});

function moveSlide(button, direction) {
    // 1. Buscamos el contenedor padre (carrusel-container)
    const container = button.closest('.carrusel-container');
    if (!container) return; // Seguridad por si acaso

    // 2. Buscamos todas las diapositivas dentro de ese contenedor
    const slides = container.querySelectorAll('.carrusel-slide');

    // 3. Encontramos la que tiene la clase 'active'
    let currentIndex = Array.from(slides).findIndex(slide => slide.classList.contains('active'));

    // Si no hay ninguna activa por error, activamos la primera
    if (currentIndex === -1) {
        slides[0].classList.add('active');
        return;
    }

    // 4. Quitamos la clase 'active' de la actual
    slides[currentIndex].classList.remove('active');

    // 5. Calculamos la nueva posición
    currentIndex += direction;

    // Si llegamos al final, volvemos al inicio (y viceversa)
    if (currentIndex >= slides.length) {
        currentIndex = 0;
    } else if (currentIndex < 0) {
        currentIndex = slides.length - 1;
    }

    // 6. Mostramos la nueva imagen
    slides[currentIndex].classList.add('active');
}

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();

        const targetId = this.getAttribute('href');
        const targetElement = document.querySelector(targetId);

        if (targetElement) {
            const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset;
            const startPosition = window.pageYOffset;
            const distance = targetPosition - startPosition - 150; // El -150 es para que no lo tape el menú
            let startTime = null;

            // DURACIÓN EN MILISEGUNDOS (2000ms = 2 segundos)
            // Aumenta este número si lo quieres aún más lento
            const duration = 2000; 

            function animation(currentTime) {
                if (startTime === null) startTime = currentTime;
                const timeElapsed = currentTime - startTime;
                
                // Función "EaseInOut" para que empiece lento, acelere y frene suavemente
                const run = ease(timeElapsed, startPosition, distance, duration);
                
                window.scrollTo(0, run);
                if (timeElapsed < duration) requestAnimationFrame(animation);
            }

            function ease(t, b, c, d) {
                t /= d / 2;
                if (t < 1) return c / 2 * t * t + b;
                t--;
                return -c / 2 * (t * (t - 2) - 1) + b;
            }

            requestAnimationFrame(animation);
        }
    });
});