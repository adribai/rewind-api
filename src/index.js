import { env } from "./config/env.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import router from "./routers/router.js"
import connectDB from "./config/db.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser()); // rellena req.cookies


app.use("/",router); // en la ruta /, usa router
app.use(notFound);     // ninguna ruta coincide -> 404
app.use(errorHandler); // siempre el último: convierte los errores en respuestas

await connectDB();

app.listen(env.APP_PORT, ()=>{
    console.log(`app en marcha: http://localhost:${env.APP_PORT}/api`)
});
