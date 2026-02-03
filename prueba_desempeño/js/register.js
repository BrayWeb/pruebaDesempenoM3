const api_users = "http://localhost:3000/users";
const button = document.getElementById("button");

button.addEventListener("click", async function () {
  const nombre = document.getElementById("nombre").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const alertDanger = document.getElementById("alert-danger");

  // Clear previous alerts
  alertDanger.innerHTML = "";

  if (nombre === "" || email === "" || password === "") {
    alertDanger.innerHTML = `<div class="alert alert-danger">Por favor, rellena todos los campos.</div>`;
    return;
  }

  try {
    //1. CHECK IF THE USER ALREADY EXISTS
    // We used a JSON Server filter
    const checkRes = await fetch(`${api_users}?email=${email}`);
    const existingUsers = await checkRes.json();

    if (existingUsers.length > 0) {
      alertDanger.innerHTML = `<div class="alert alert-warning">Este correo ya está registrado. Intenta con otro.</div>`;
      return; // We stop execution here
    }

    // 2. IF IT DOES NOT EXIST, WE PROCEED TO CREATE IT
    const newUser = {
      nombre,
      email,
      password,
      rol: "user",
    };

    const response = await fetch(api_users, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });

    if (response.ok) {
      alert("¡Usuario registrado con éxito!");
      window.location.href = "./login.html";
    }
  } catch (error) {
    console.error("Error:", error);
    alertDanger.innerHTML = `<div class="alert alert-danger">Error de conexión con el servidor.</div>`;
  }
});
