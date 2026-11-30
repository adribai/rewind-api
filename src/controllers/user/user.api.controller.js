import bcrypt from "bcrypt";
import mongoose from "mongoose";
import userRepository from "../../repositories/user.repository.js";
import { HttpError } from "../../utils/HttpError.js";

const checkId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new HttpError(400, "El id no es válido");
    }
};

// _________________ READ

//-- lista de datos (solo admin, lo controla el router)

const getAll = async (req,res)=>{
    const users= await userRepository.getAll();
    res.json({data:users});
};

//-- dato individual

const getById = async (req,res)=>{
    checkId(req.params.id);
    const user= await userRepository.getById(req.params.id);
    if(!user){
        throw new HttpError(404, "El usuario no existe");
    }
    res.json({data:user});
};


// _________________ UPDATE

//-- solo se puede cambiar lo permitido; el rol, solo el admin

const modify = async (req,res)=>{
    checkId(req.params.id);
    const { userName, userEmail, userPassword, userRole } = req.body;
    const data = { userName, userEmail };

    if (userPassword !== undefined) {
        if (typeof userPassword !== "string" || userPassword.length < 8) {
            throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
        }
        data.userPassword = await bcrypt.hash(userPassword, 10);
    }

    if (userRole !== undefined) {
        if (req.user.role !== "admin") {
            throw new HttpError(403, "Solo un admin puede cambiar el rol");
        }
        data.userRole = userRole;
    }

    const user= await userRepository.modify(req.params.id, data);
    if(!user){
        throw new HttpError(404, "El usuario no existe");
    }
    res.json({data:user});
};


// _________________ DELETE

const remove = async (req, res) =>{
    checkId(req.params.id);
    const user = await userRepository.getById(req.params.id);
    if(!user){
        throw new HttpError(404, "El usuario no existe");
    }
    await userRepository.remove(req.params.id);
    res.json({message: "Usuario eliminado"});
};


export default{
    getAll,
    getById,
    modify,
    remove
}