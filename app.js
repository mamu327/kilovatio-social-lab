// 1. "Memoria" del Lab: Aquí guardamos todo el CSV para poder buscar sin recargar
let todosLosDatos = [];
const rutaCSV = 'data/share-electricity-renewables.csv';

// 2. Función que arranca todo
function iniciarLab() {
    // MODIFICADO: Mensaje inicial de carga
    const mensajeEstado = document.getElementById('mensajeEstadoTabla');
    if (mensajeEstado) {
        mensajeEstado.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i> Conectando con el laboratorio de datos...';
    }
    Papa.parse(rutaCSV, {
        download: true,
        header: true,
        dynamicTyping: true,
        complete: function(results) {
            // MODIFICADO: Verificamos si hay datos antes de procesar
            if (!results.data || results.data.length === 0) {
                mostrarErrorEnPantalla("El archivo está vacío o el formato no es compatible.");
                return;
            }
            // Guardamos los datos en nuestra variable global
            todosLosDatos = results.data.filter(fila => {
        return fila.Entity && fila.Code && fila.Code.length === 3;
    }); 

    console.log("Datos limpios cargados:", todosLosDatos.length);
            
            // Mostramos los datos iniciales y activamos el buscador
            mostrarEnTabla(todosLosDatos);
            configurarBuscador();
           //Activacion//
            llenarListaPaises();
            //Para mostrar el resumen estadistico del pais con menor y mayor produccion de energia verde//
            mostrarResumenEstadistico();
              // Para que el Grafica no se vea vacío al abrir la página,queda Colombia por defecto//
            actualizarGrafica('Colombia');
        },
        // MODIFICADO: Aquí capturamos errores de red o archivo no encontrado


        error: function(err) {
            console.error("No se pudo cargar el archivo de Kaggle:", err);
            mostrarErrorEnPantalla("No pudimos conectar con la base de datos (Error 404 o Red).");
        }
    });
}

// MODIFICADO: Nueva función para pintar el error estéticamente en la tabla
function mostrarErrorEnPantalla(mensaje) {
    const tablaBody = document.getElementById('tablaDatos');
    if (tablaBody) {
        tablaBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center py-5">
                    <div class="alert alert-warning d-inline-block shadow-sm" role="alert">
                        <i class="fas fa-exclamation-triangle me-2"></i> 
                        <strong>Modo Offline:</strong> ${mensaje}
                    </div>
                </td>
            </tr>`;
    }
}

// MODIFICADO: Detección de pérdida de internet en tiempo real
window.addEventListener('offline', () => {
    alert("⚠️ Se ha perdido la conexión a internet. Algunas funciones podrían fallar.");
});


// ==> NUEVA FUNCIÓN: Genera las opciones del selector automáticamente
function llenarListaPaises() {
    const selectPais = document.getElementById('selectPais');
    if (!selectPais) return;

    // Obtenemos nombres únicos y los ordenamos alfabéticamente
    const paisesUnicos = [...new Set(todosLosDatos.map(fila => fila.Entity))].sort();

    selectPais.innerHTML = '<option value="" selected disabled>Selecciona un país...</option>';
    paisesUnicos.forEach(pais => {
        const option = document.createElement('option');
        option.value = pais;
        option.textContent = pais;
        selectPais.appendChild(option);
    });
}

// 3. Función para dibujar la tabla (Ahora es más flexible)
function mostrarEnTabla(datosParaMostrar) {
    const tablaBody = document.getElementById('tablaDatos');
    if (!tablaBody) return;

    tablaBody.innerHTML = ''; 

    // Si no hay resultados en la búsqueda
    if (datosParaMostrar.length === 0) {
        tablaBody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">No se encontraron coincidencias.</td></tr>';
        return;
    }

    // Buscamos la columna de porcentaje (por si el nombre cambia)
    const nombreColumna = Object.keys(datosParaMostrar[0] || {}).find(col => col.includes('Renewables') || col.includes('%'));

    // Mostramos máximo 30 resultados para que la página vuele
    datosParaMostrar.slice(0, 30).forEach(fila => {
        const valorRaw = fila[nombreColumna];
        const porcentaje = (typeof valorRaw === 'number') ? valorRaw.toFixed(2) : '0.00';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${fila.Entity}</td>
            <td>${fila.Code || 'N/A'}</td>
            <td>${fila.Year}</td>
            <td><span class="badge bg-success">${porcentaje}%</span></td>
        `;
        tablaBody.appendChild(tr);
    });
}

// 4. El "cerebro" del buscador
function configurarBuscador() {
    const inputBuscador = document.getElementById('buscarPais');
    if (!inputBuscador) return;

    inputBuscador.addEventListener('input', (e) => {
        const termino = e.target.value.toLowerCase();
        
        // Filtramos en tiempo real
        const resultados = todosLosDatos.filter(fila => 
            fila.Entity.toLowerCase().includes(termino)
        );

        mostrarEnTabla(resultados);
    });
}

// ==> NUEVA FUNCIÓN: LÓGICA DE CÁLCULO DE LA CALCULADORA
// Se activa cuando el usuario envía el formulario
document.addEventListener('submit', function(e) {
    if (e.target && e.target.id === 'formCalculadora') {
        e.preventDefault();

        const paisSeleccionado = document.getElementById('selectPais').value;
        const consumoKwh = parseFloat(document.getElementById('consumoKwh').value);

        // Buscamos el último año disponible de ese país
        const datosPais = todosLosDatos.filter(f => f.Entity === paisSeleccionado);
        const ultimoDato = datosPais[datosPais.length - 1]; 

        if (ultimoDato) {
            const nombreColumna = Object.keys(ultimoDato).find(col => col.includes('%'));
            const porcentajeLimpio = ultimoDato[nombreColumna];
            const kwhVerdes = (consumoKwh * (porcentajeLimpio / 100)).toFixed(2);

            // Actualizar Interfaz
            document.getElementById('mensajeEspera').classList.add('d-none');
            document.getElementById('resultadoCalculo').classList.remove('d-none');
            
            document.getElementById('nombrePais').textContent = paisSeleccionado;
            document.getElementById('valorLimpio').textContent = porcentajeLimpio.toFixed(2);
            document.getElementById('kwhLimpio').textContent = kwhVerdes;
            
            const barra = document.getElementById('barraProgreso');
            barra.style.width = porcentajeLimpio + '%';
            barra.textContent = porcentajeLimpio.toFixed(1) + '%';
            // Visualizacion de la grafica//
            actualizarGrafica(paisSeleccionado);
        }
    }
});

// 5. Encender el motor al cargar la página
document.addEventListener('DOMContentLoaded', iniciarLab);

// 6. Función para crear/actualizar la gráfica
let miGrafica; // Variable global para controlar la gráfica

function actualizarGrafica(nombrePais) {
    const canvas = document.getElementById('graficaEvolucion');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // 1. Filtrar datos del país seleccionado y ordenar por año
    const datosHistoricos = todosLosDatos
        .filter(f => f.Entity === nombrePais)
        .sort((a, b) => a.Year - b.Year);

    const años = datosHistoricos.map(f => f.Year);
    const porcentajes = datosHistoricos.map(f => {
        const col = Object.keys(f).find(c => c.includes('%'));
     const valor = f[col];
    // Si el valor no es un número válido, devolvemos 0 o lo ignoramos
    return (typeof valor === 'number' && !isNaN(valor)) ? valor : 0;
});

    // 2. Destruir gráfica anterior si existe (evita errores visuales)
    if (miGrafica) {
        miGrafica.destroy();
    }

    // 3. Crear la nueva gráfica
    miGrafica = new Chart(ctx, {
        type: 'line',
        data: {
            labels: años,
            datasets: [{
                label: `Transición Energética en ${nombrePais} (%)`,
                data: porcentajes,
                borderColor: '#198754',
                backgroundColor: 'rgba(25, 135, 84, 0.1)',
                fill: true,
                tension: 0.3,
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true, max: 100 }
            }
        }
    });
}

    // 7. Función para el Resumen Estadístico
function mostrarResumenEstadistico() {
    const contenedor = document.getElementById('resumenEstadistico');
    if (!contenedor || todosLosDatos.length === 0) return;

  // 1. Obtenemos el último registro disponible de CADA país
    const ultimosDatosPorPais = [];
    const nombresPaises = [...new Set(todosLosDatos.map(f => f.Entity))];

    nombresPaises.forEach(nombre => {
        const registros = todosLosDatos.filter(f => f.Entity === nombre);
        const ultimoRegistro = registros[registros.length - 1];
        if (ultimoRegistro) {
            ultimosDatosPorPais.push(ultimoRegistro);
        }
    });
    

    // 2. Identificamos la columna de porcentaje
    const nombreColumna = Object.keys(ultimosDatosPorPais[0]).find(col => col.includes('%'));

// 3. Ordenamos numéricamente
    const datosOrdenados = ultimosDatosPorPais.sort((a, b) => {
        return (b[nombreColumna] || 0) - (a[nombreColumna] || 0);
    });

    const lider = datosOrdenados[0]; 
    const rezagado = datosOrdenados[datosOrdenados.length - 1];

  

    // 4. Insertamos en el HTML (Incluyendo el año individual de cada uno)
    contenedor.innerHTML = `
        <div class="row g-3 text-center">
            <div class="col-md-6">
                <div class="p-3 bg-success bg-opacity-10 border border-success rounded-3 shadow-sm">
                    <i class="fas fa-trophy text-success mb-2 fa-2x"></i>
                    <h6 class="fw-bold mb-1">Líder Global (${lider.Year})</h6>
                    <p class="mb-0 fs-5"><strong>${lider.Entity}:</strong> ${lider[nombreColumna].toFixed(2)}%</p>
                </div>
            </div>
            <div class="col-md-6">
                <div class="p-3 bg-danger bg-opacity-10 border border-danger rounded-3 shadow-sm">
                    <i class="fas fa-exclamation-triangle text-danger mb-2 fa-2x"></i>
                    <h6 class="fw-bold mb-1">Menor Participación (${rezagado.Year})</h6>
                    <p class="mb-0 fs-5"><strong>${rezagado.Entity}:</strong> ${rezagado[nombreColumna].toFixed(2)}%</p>
                </div>
            </div>
        </div>
    `;
}

// ==> NUEVA FUNCIÓN: Dispara las animaciones al cargar completamente
window.addEventListener('load', function() {
    // Buscamos todos los elementos con la clase
    const elementosParaAnimar = document.querySelectorAll('.animate-on-load');
    
    // Les añadimos una clase 'active' que el CSS podría usar (aunque ya funciona sin esto, es buena práctica)
    elementosParaAnimar.forEach(elemento => {
        elemento.classList.add('active');
    });
});