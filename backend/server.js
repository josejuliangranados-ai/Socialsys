
const actividadesRoutes = require("./routes/actividades");
const loginRoutes = require("./routes/login");
const adminRoutes = require("./routes/admin");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/login", loginRoutes);
app.use("/api/actividades", actividadesRoutes);
app.use("/api/admin", adminRoutes);

// Ruta de prueba
app.get("/", (req, res) => {
    res.send("🚀 Servidor SocialSys funcionando correctamente.");
});

// Puerto
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`✅ Servidor iniciado en http://localhost:${PORT}`);
});