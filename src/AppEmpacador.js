import { useEffect, useState } from "react";

const beepOk = () => {
  const audio = new Audio("https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg");
  audio.play();
};

const beepError = () => {
  const audio = new Audio("https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg");
  audio.play();
};

const API = "https://hilorama-backend.onrender.com";

const coloresEstado = {
  EN_PROCESO: "#FACC15",
  INCOMPLETA: "#DC2626",
  COMPLETA: "#16A34A",
};

function BarraProgreso({ porcentaje, estado }) {
  return (
    <div style={{ marginTop: 10 }}>
      <div
        style={{
          width: "100%",
          height: 14,
          background: "#E5E7EB",
          borderRadius: 10,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${porcentaje}%`,
            height: "100%",
            background: coloresEstado[estado],
            transition: "width 0.3s ease",
          }}
        />
      </div>
      <small>{porcentaje}% completado</small>
    </div>
  );
}

function App() {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(null);
  const [mensaje, setMensaje] = useState("");

  const [notas, setNotas] = useState([]);
  const [notaActiva, setNotaActiva] = useState(null);
  const [progreso, setProgreso] = useState(0);
  const [scan, setScan] = useState("");
  const [scanMensaje, setScanMensaje] = useState("");
  const [productoError, setProductoError] = useState(null);
  const estilosAnimacion = `
  @keyframes shake {
    0% { transform: translateX(0); }
    25% { transform: translateX(-4px); }
    50% { transform: translateX(4px); }
    75% { transform: translateX(-4px); }
    100% { transform: translateX(0); }
  }
  `;

  /* ======================
     LOGIN
  ====================== */
  const login = async () => {
    const res = await fetch(`${API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, password }),
    });

    const data = await res.json();
    if (!res.ok) {
      setMensaje(data.error);
      return;
    }

    setToken(data.token);
    setMensaje(`Bienvenido ${data.nombre}`);
  };
  const actualizarProgreso = async (id) => {
    const res = await fetch(`${API}/notas/${id}/progreso`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    setProgreso(data.porcentaje);
  };
  const enviarScan = async (codigo) => {
    const res = await fetch(
      `${API}/notas/${notaActiva.id}/scan`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ codigo }),
      }
    );

    const data = await res.json();

    if (!res.ok) {
      setScanMensaje(data.error || "Error de escaneo");
      beepError();
      // 👇 marcar producto en error
      setProductoError(codigo);
      // 👇 quitar el parpadeo después de 1s
      setTimeout(() => setProductoError(null), 2000);
      return;
    }
    beepOk();

    setScanMensaje("✔ Producto agregado");
    setTimeout(() => setScanMensaje(""), 1500);

    setNotaActiva({
      
      ...notaActiva,
      estado: data.estado_nota,
      productos: notaActiva.productos.map((p) =>
        p.codigo === data.producto.codigo ? data.producto : p
      ),
    });
    actualizarProgreso(notaActiva.id);  
  };   
  
  /* ======================
     CARGAR NOTAS
  ====================== */
  useEffect(() => {
    if (!token) return;

    fetch(`${API}/notas-pagadas`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setNotas(data);
        } else {
          console.error("Respuesta inválida:", data);
          setNotas([]); // 🔐 evita el crash
        }
      });

  }, [token]);

  /* ======================
     PROGRESO NOTA
  ====================== */
  useEffect(() => {
    if (!notaActiva) return;

    fetch(`${API}/notas/${notaActiva.id}/progreso`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => setProgreso(data.porcentaje));
  }, [notaActiva, token]);

  /* ======================
     AJUSTAR PRODUCTO
  ====================== */
  const ajustar = async (codigo, cantidad) => {
    const res = await fetch(
      `${API}/notas/${notaActiva.id}/producto/ajustar`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ codigo, cantidad }),
      }
    );

    const data = await res.json();
    if (!res.ok) {
      alert(data.error);
      return;
    }

    const nuevaNota = {
      ...notaActiva,
      estado: data.estado_nota,
      productos: notaActiva.productos.map((p) =>
        p.codigo === data.producto.codigo ? data.producto : p
      ),
    };

    setNotaActiva(nuevaNota);
    setNotas(notas.map(n => n.id === nuevaNota.id ? nuevaNota : n));
    actualizarProgreso(notaActiva.id);
  };


  
  /* ======================
     REINICIAR NOTA
  ====================== */
  const reiniciarNota = async () => {
    if (!window.confirm("¿Reiniciar toda la nota?")) return;

    const res = await fetch(
      `${API}/notas/${notaActiva.id}/reset`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await res.json();
    setNotaActiva(data);
    setNotas(notas.map(n => n.id === data.id ? data : n));
  };

  /* ======================
     LOGIN UI
  ====================== */
  if (!token) {
    return (
      <div style={{ maxWidth: 400, margin: "auto", padding: 30 }}>
        <h1>Hilorama</h1>

        <input
          placeholder="Usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          style={{ width: "100%", padding: 10 }}
        />
        <br /><br />

        <input
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 10 }}
        />
        <br /><br />

        <button
          onClick={login}
          style={{
            width: "100%",
            padding: 12,
            background: "#111827",
            color: "#fff",
            borderRadius: 8,
          }}
        >
          Entrar
        </button>

        <p>{mensaje}</p>
      </div>
    );
  }

  /* ======================
     NOTA ABIERTA
  ====================== */
  if (notaActiva) {
    return (
      <div style={{ padding: 20 }}>
        <h2>{notaActiva.id}</h2>
        <p><strong>Cliente:</strong> {notaActiva.cliente}</p>
        <p><strong>Estado:</strong> {notaActiva.estado}</p>

        <BarraProgreso
          porcentaje={progreso}
          estado={notaActiva.estado}
        />
        {notaActiva.estado === "COMPLETA" && (
          <div style={{
            marginTop: 10,
            padding: 10,
            background: "#DCFCE7",
            color: "#166534",
            borderRadius: 8,
            fontWeight: "bold"
          }}>
            ✅ Nota completada correctamente
          </div>
        )}

        <div style={{ marginTop: 15 }}>
          <input
            autoFocus
            disabled={notaActiva.estado === "COMPLETA"}
            placeholder={
              notaActiva.estado === "COMPLETA"
                ? "Nota completada"
                : "Escanea el código..."
            }
            value={scan}
            onChange={(e) => setScan(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && notaActiva.estado !== "COMPLETA") {
                enviarScan(scan.trim());
                setScan("");
              }
            }}
            style={{
              width: "100%",
              padding: 12,
              fontSize: 16,
              borderRadius: 8,
              border: "2px solid #111827",
              background: notaActiva.estado === "COMPLETA" ? "#E5E7EB" : "#fff",
              cursor: notaActiva.estado === "COMPLETA" ? "not-allowed" : "text",
            }}
          />

          <small style={{ color: "#374151" }}>
            Escanea el código de barras (ENTER automático)
          </small>

          {scanMensaje && (
            <div
              style={{
                marginTop: 5,
                color: scanMensaje.startsWith("✔") ? "#16A34A" : "#DC2626",
              }}
            >
              {scanMensaje}
            </div>
          )}
        </div>
  
        {notaActiva.productos.map((p) => {
          const completo = p.pz_empacadas === p.pz_requeridas;
          const enError = productoError === p.codigo;

          return (
            <div
              key={p.codigo}
              style={{
                marginTop: 15,
                padding: 15,
                borderRadius: 10,

                background: enError
                  ? "#FEE2E2"
                  : completo
                  ? "#DCFCE7"
                  : "#F9FAFB",

                border: enError
                  ? "2px solid #DC2626"
                  : completo
                  ? "2px solid #16A34A"
                  : "1px solid #E5E7EB",

                animation: enError ? "shake 0.3s ease-in-out 2" : "none",
              }}
            >
              <strong>{p.codigo}</strong>

              <div>
                {p.pz_empacadas} / {p.pz_requeridas}
              </div>

              {completo && (
                <div
                  style={{
                    marginTop: 6,
                    color: "#166534",
                    fontWeight: "bold",
                    fontSize: 14,
                  }}
                >
                  ✔ Producto completo
                </div>
              )}

              {enError && (
                <div
                  style={{
                    marginTop: 6,
                    color: "#DC2626",
                    fontWeight: "bold",
                    fontSize: 14,
                  }}
                >
                  ⚠ Producto lleno / inválido
                </div>
              )}

              <div style={{ marginTop: 8 }}>
                <button onClick={() => ajustar(p.codigo, -1)}>-</button>
                <button onClick={() => ajustar(p.codigo, 1)}>+</button>
              </div>
            </div>
          );
        })}



        <button
          onClick={reiniciarNota}
          style={{
            marginTop: 20,
            width: "100%",
            padding: 12,
            background: "#DC2626",
            color: "#fff",
            borderRadius: 8,
          }}
        >
          Reiniciar nota completa
        </button>

        <br /><br />
        <button onClick={() => setNotaActiva(null)}>⬅ Volver</button>
      </div>
    );
  }

  /* ======================
     LISTA DE NOTAS
  ====================== */
  return (
    <div style={{ padding: 20 }}>
      <h1>Notas asignadas</h1>

      {Array.isArray(notas) && notas.map((nota) => (
        <div
          key={nota.id}
          onClick={() => setNotaActiva(nota)}
          style={{
            cursor: "pointer",
            padding: 15,
            borderRadius: 10,
            marginBottom: 12,
            background: coloresEstado[nota.estado],
          }}
        >
          <strong>{nota.id}</strong><br />
          Cliente: {nota.cliente}<br />
          Estado: {nota.estado}
        </div>
      ))}
    </div>
  );
}

export default App;



