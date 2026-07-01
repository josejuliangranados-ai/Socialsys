const mysql = require("mysql2");

const conexion = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "servicio_social"
});

conexion.connect(err=>{
    if(err){
        console.log(err);
    }else{
        console.log("Base de datos conectada");
    }
});

module.exports = conexion;