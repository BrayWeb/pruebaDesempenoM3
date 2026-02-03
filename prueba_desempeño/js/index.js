
const API_URL = "http://localhost:3000/tareas";

// Variable to store the current filter
let filtroActual = "todas";

// DOM Elements
const taskForm = document.getElementById("taskForm");
const tasksList = document.getElementById("tasksList");
const emptyState = document.getElementById("emptyState");
const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");

// ========================================
// LOAD TASKS WHEN THE PAGE LOADS
// ========================================
document.addEventListener("DOMContentLoaded", () => {
  cargarTareas();
  establecerFechaMinima();
});

// ========================================
// SET MINIMUM DATE (TODAY)
// ========================================
function establecerFechaMinima() {
  const hoy = new Date().toISOString().split("T")[0];
  document.getElementById("fecha").value = hoy;
  document.getElementById("fecha").min = hoy;
}

// ========================================
// READ - GET ALL TASKS
// ========================================
async function cargarTareas() {
  try {
    const response = await fetch(API_URL);
    const tareas = await response.json();

    // Update statistics
    actualizarEstadisticas(tareas);

    // Filter and display tasks
    const tareasFiltradas = aplicarFiltro(tareas);

    if (tareasFiltradas.length === 0) {
      tasksList.innerHTML = "";
      emptyState.style.display = "block";
    } else {
      emptyState.style.display = "none";
      mostrarTareas(tareasFiltradas);
    }
  } catch (error) {
    console.error("Error al cargar tareas:", error);
    mostrarAlerta(
      "Error al cargar las tareas. Asegúrate de que JSON Server esté ejecutándose.",
      "danger",
    );
  }
}

// ========================================
// Update statistics
// ========================================
function actualizarEstadisticas(tareas) {
  const total = tareas.length;
  const completadas = tareas.filter((t) => t.completada).length;
  const pendientes = total - completadas;
  const porcentaje = total > 0 ? Math.round((completadas / total) * 100) : 0;

  document.getElementById("totalTareas").textContent = total;
  document.getElementById("tareasPendientes").textContent = pendientes;
  document.getElementById("tareasCompletadas").textContent = completadas;
  document.getElementById("porcentajeCompletado").textContent =
    porcentaje + "%";
}

// ========================================
// APPLY FILTER
// ========================================
function aplicarFiltro(tareas) {
  switch (filtroActual) {
    case "pendientes":
      return tareas.filter((t) => !t.completada);
    case "completadas":
      return tareas.filter((t) => t.completada);
    default:
      return tareas;
  }
}

// ========================================
// SHOW TASKS IN THE DOM
// ========================================
function mostrarTareas(tareas) {
  tasksList.innerHTML = "";

  tareas.forEach((tarea) => {
    const taskCard = document.createElement("div");
    taskCard.className = "mb-3";

    // Determine if the date has already passed
    const fechaLimite = new Date(tarea.fecha);
    const hoy = new Date();
    const estaVencida = fechaLimite < hoy && !tarea.completada;

    taskCard.innerHTML = `
            <div class="card task-card prioridad-${tarea.prioridad} ${tarea.completada ? "completada" : ""}">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <div class="d-flex align-items-center mb-2">
                                <div class="form-check me-3">
                                    <input 
                                        class="form-check-input" 
                                        type="checkbox" 
                                        ${tarea.completada ? "checked" : ""}
                                        onchange="toggleCompletada(${tarea.id}, ${!tarea.completada})"
                                        style="cursor: pointer; width: 20px; height: 20px;">
                                </div>
                                <div>
                                    <h5 class="card-title mb-1">${tarea.titulo}</h5>
                                </div>
                            </div>
                            
                            ${tarea.descripcion ? `<p class="card-text text-muted mb-2">${tarea.descripcion}</p>` : ""}
                            
                            <small class="text-muted">
                                <i class="bi bi-calendar-event"></i> 
                                ${formatearFecha(tarea.fecha)}
                            </small>
                        </div>
                        
                        <div class="btn-group-vertical" role="group">
                            <button 
                                class="btn btn-sm btn-outline-primary" 
                                onclick="editarTarea(${tarea.id})"
                                title="Editar">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button 
                                class="btn btn-sm btn-outline-danger btn " 
                                onclick="deleteTask(${tarea.id},)"
                                title="Eliminar">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    tasksList.appendChild(taskCard);
  });
}

// ========================================
// FORMAT DATE
// ========================================
function formatearFecha(fechaStr) {
  const fecha = new Date(fechaStr + "T00:00:00");
  const opciones = { year: "numeric", month: "long", day: "numeric" };
  return fecha.toLocaleDateString("es-ES", opciones);
}

async function toggleCompletada(id, completada) {
  try {
    // Get current task
    const response = await fetch(`${API_URL}/${id}`);
    const tarea = await response.json();

    // Update only the completed field
    tarea.completada = completada;

    await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(tarea),
    });

    cargarTareas();
  } catch (error) {
    console.error("Error al actualizar tarea:", error);
    mostrarAlerta("Error al actualizar el estado de la tarea", "danger");
  }
}

// ========================================
// CREATE/UPDATE - MANAGE FORM SUBMISSION
// ========================================
taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Get form values
  const tarea = {
    titulo: document.getElementById("titulo").value,
    descripcion: document.getElementById("descripcion").value,
    prioridad: document.getElementById("prioridad").value,
    fecha: document.getElementById("fecha").value,
    completada: false,
  };

  const taskId = document.getElementById("taskId").value;

  try {
    if (taskId) {
      // UPDATE - Update existing task
      // First we obtain the task to maintain the completed state
      const response = await fetch(`${API_URL}/${taskId}`);
      const tareaActual = await response.json();
      tarea.completada = tareaActual.completada;

      await actualizarTarea(taskId, tarea);
    } else {
      // CREATE - Create new task
      await crearTarea(tarea);
    }

    // Limpiar formulario y recargar lista
    limpiarFormulario();
    cargarTareas();
  } catch (error) {
    console.error("Error al guardar tarea:", error);
    mostrarAlerta("Error al guardar la tarea", "danger");
  }
});

// ========================================
// CREATE - CREATE NEW TASK
// ========================================
async function crearTarea(tarea) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(tarea),
  });

  if (response.ok) {
    mostrarAlerta("¡Tarea creada exitosamente!", "success");
  } else {
    throw new Error("Error al crear tarea");
  }
}

// ========================================
// CLEAR FORM
// ========================================
function limpiarFormulario() {
  taskForm.reset();
  document.getElementById("taskId").value = "";
  formTitle.textContent = "Agregar Nueva Tarea";
  submitBtn.innerHTML = '<i class="bi bi-save"></i> Guardar Tarea';
  cancelBtn.style.display = "none";
  establecerFechaMinima();
}

// Cancel button event
cancelBtn.addEventListener("click", limpiarFormulario);

// ========================================
// SHOW ALERTS
// ========================================
function mostrarAlerta(mensaje, tipo) {
  const alertDiv = document.createElement("div");
  alertDiv.className = `alert alert-${tipo} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
  alertDiv.style.zIndex = "9999";
  alertDiv.style.minWidth = "300px";
  alertDiv.innerHTML = `
        ${mensaje}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

  document.body.appendChild(alertDiv);

  setTimeout(() => {
    alertDiv.remove();
  }, 3000);
}

function logout() {
  localStorage.removeItem("userSession");
  window.location.href = "login.html";
}
