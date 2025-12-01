// ==================== CONFIGURACIÓN ====================
const CODIGO_CORRECTO = "1815"
const MAX_INTENTOS = 3
const TIEMPO_BLOQUEO = 5 * 60 * 1000
const TIEMPO_SESION = 8 * 60 * 60 * 1000

// ==================== ELEMENTOS ====================
const loginForm = document.getElementById("login-form")
const pinInput = document.getElementById("pin")
const loginBtn = document.getElementById("loginBtn")
const errorMessage = document.getElementById("error-message")
const lockoutMessage = document.getElementById("lockout-message")
const attemptsInfo = document.getElementById("attemptsInfo")

// ==================== FUNCIONES ====================

function getIntentos() {
  try {
    const data = localStorage.getItem("login_intentos")
    return data ? JSON.parse(data) : { count: 0, timestamp: null }
  } catch (e) {
    console.error("[v0] Error al obtener intentos:", e)
    return { count: 0, timestamp: null }
  }
}

function setIntentos(count, timestamp = Date.now()) {
  try {
    localStorage.setItem("login_intentos", JSON.stringify({ count, timestamp }))
  } catch (e) {
    console.error("[v0] Error al guardar intentos:", e)
  }
}

function estaBloqueado() {
  const intentos = getIntentos()
  if (intentos.count >= MAX_INTENTOS && intentos.timestamp) {
    const tiempoTranscurrido = Date.now() - intentos.timestamp
    if (tiempoTranscurrido < TIEMPO_BLOQUEO) {
      return { bloqueado: true, tiempoRestante: TIEMPO_BLOQUEO - tiempoTranscurrido }
    } else {
      setIntentos(0, null)
      return { bloqueado: false }
    }
  }
  return { bloqueado: false }
}

function formatTiempo(ms) {
  const minutos = Math.floor(ms / 60000)
  const segundos = Math.floor((ms % 60000) / 1000)
  return `${minutos}:${segundos.toString().padStart(2, "0")}`
}

function mostrarError(mensaje) {
  errorMessage.textContent = mensaje
  errorMessage.classList.remove("hidden")
  errorMessage.classList.add("shake")
  setTimeout(() => errorMessage.classList.remove("shake"), 500)

  const timeout = setTimeout(() => {
    errorMessage.classList.add("hidden")
  }, 4000)

  return () => clearTimeout(timeout)
}

function mostrarBloqueo(tiempoRestante) {
  const tiempoFormateado = formatTiempo(tiempoRestante)
  lockoutMessage.textContent = `⏱️ Demasiados intentos. Espera ${tiempoFormateado}`
  lockoutMessage.classList.remove("hidden")

  pinInput.disabled = true
  loginBtn.disabled = true

  const interval = setInterval(() => {
    const estado = estaBloqueado()
    if (!estado.bloqueado) {
      clearInterval(interval)
      lockoutMessage.classList.add("hidden")
      pinInput.disabled = false
      loginBtn.disabled = false
      actualizarInfoIntentos()
    } else {
      const tiempo = formatTiempo(estado.tiempoRestante)
      lockoutMessage.textContent = `⏱️ Demasiados intentos. Espera ${tiempo}`
    }
  }, 1000)
}

function actualizarInfoIntentos() {
  const intentos = getIntentos()
  const intentosRestantes = MAX_INTENTOS - intentos.count

  if (intentos.count > 0 && intentos.count < MAX_INTENTOS) {
    attemptsInfo.textContent = `⚠️ ${intentosRestantes} ${intentosRestantes === 1 ? "intento" : "intentos"} restante(s)`
    attemptsInfo.style.color = intentosRestantes === 1 ? "#ef4444" : "#fb923c"
  } else {
    attemptsInfo.textContent = ""
  }
}

function verificarSesion() {
  try {
    const sesion = localStorage.getItem("sesion_activa")
    if (sesion) {
      const sesionData = JSON.parse(sesion)
      if (Date.now() - sesionData.timestamp < TIEMPO_SESION) {
        window.location.href = "inicio.html"
      } else {
        localStorage.removeItem("sesion_activa")
      }
    }
  } catch (e) {
    console.error("[v0] Error al verificar sesión:", e)
    localStorage.removeItem("sesion_activa")
  }
}

function crearSesion() {
  try {
    localStorage.setItem("sesion_activa", JSON.stringify({ timestamp: Date.now() }))
  } catch (e) {
    console.error("[v0] Error al crear sesión:", e)
  }
}

// ==================== MANEJO DEL FORMULARIO ====================

loginForm.addEventListener("submit", (e) => {
  e.preventDefault()

  const estado = estaBloqueado()
  if (estado.bloqueado) {
    mostrarBloqueo(estado.tiempoRestante)
    return
  }

  const codigo = pinInput.value.trim()

  if (!codigo) {
    mostrarError("Por favor ingresa un código")
    return
  }

  loginBtn.disabled = true
  loginBtn.innerHTML = "<span>Verificando...</span>"

  setTimeout(() => {
    if (codigo === CODIGO_CORRECTO) {
      loginBtn.innerHTML = "<span>✓ Acceso concedido</span>"
      loginBtn.style.background = "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"

      setIntentos(0, null)
      crearSesion()

      setTimeout(() => {
        window.location.href = "inicio.html"
      }, 800)
    } else {
      const intentos = getIntentos()
      const nuevoCount = intentos.count + 1

      if (nuevoCount >= MAX_INTENTOS) {
        setIntentos(nuevoCount, Date.now())
        mostrarBloqueo(TIEMPO_BLOQUEO)
      } else {
        setIntentos(nuevoCount, intentos.timestamp)
        const intentosRestantes = MAX_INTENTOS - nuevoCount
        mostrarError(
          `Código incorrecto. ${intentosRestantes} ${intentosRestantes === 1 ? "intento" : "intentos"} restante(s)`,
        )
        actualizarInfoIntentos()
      }

      loginBtn.disabled = false
      loginBtn.innerHTML = '<span>Ingresar al Panel</span><span class="button-icon">→</span>'
      pinInput.value = ""
      pinInput.focus()
    }
  }, 1000)
})

// ==================== INICIALIZACIÓN ====================

verificarSesion()

const estadoInicial = estaBloqueado()
if (estadoInicial.bloqueado) {
  mostrarBloqueo(estadoInicial.tiempoRestante)
} else {
  actualizarInfoIntentos()
}

pinInput.focus()
