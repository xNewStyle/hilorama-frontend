import AppEmpacador from "./empacador/AppEmpacador";
import AppAdmin from "./admin/AppAdmin";

function App() {
  const token = localStorage.getItem("token");
  const rol = localStorage.getItem("rol");

  if (!token) {
    return <div>Login aquí</div>;
  }

  if (rol === "EMPACADOR") return <AppEmpacador token={token} />;
  if (rol === "ADMIN") return <AppAdmin token={token} />;

  return <div>Rol no autorizado</div>;
}

export default App;
