import mongoose from "mongoose";
import listitemRepository from "../../repositories/listitem.repositoy.js";
import serieRepository from "../../repositories/serie.repository.js";
import { HttpError } from "../../utils/HttpError.js";

/**
 * Busca un elemento de la lista por el :id de la ruta y comprueba que es del
 * usuario autenticado (o que es admin). Lanza 400, 404 o 403 si no.
 */
const getOwnedItem = async (req) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        throw new HttpError(400, "El id no es válido");
    }
    const listitem = await listitemRepository.getById(id);
    if (!listitem) {
        throw new HttpError(404, "Ese elemento no existe en la lista");
    }
    const isOwner = listitem.user.toString() === req.user._id;
    if (!isOwner && req.user.role !== "admin") {
        throw new HttpError(403, "No tienes permiso");
    }
    return listitem;
};


// _________________ CREATE

const create = async (req,res)=>{
    const { serie, listStatus } = req.body;

    if (!mongoose.isValidObjectId(serie)) {
        throw new HttpError(400, "El id de la serie no es válido");
    }
    const serieFound = await serieRepository.getById(serie);
    if (!serieFound || !serieFound.available) {
        throw new HttpError(404, "La serie no existe");
    }
    const repeated = await listitemRepository.getByUserAndSerie(req.user._id, serie);
    if (repeated) {
        throw new HttpError(409, "La serie ya está en tu lista");
    }

    // El usuario sale del token, nunca del body
    const listitem = await listitemRepository.create({ user: req.user._id, serie, listStatus });
    res.status(201).json({data:listitem});
};


// _________________ READ

//-- mi lista (con los datos de cada serie)

const getAll = async (req,res)=>{
    const listitems=await listitemRepository.getByUser(req.user._id);
    res.json({data:listitems});
};

//-- dato individual

const getById= async(req,res)=>{
    const listitem = await getOwnedItem(req);
    res.json({data:listitem});
};


// _________________ UPDATE

//-- solo se puede cambiar el estado

const modify = async (req,res)=>{
    await getOwnedItem(req);
    const listitem= await listitemRepository.modify(req.params.id, { listStatus: req.body.listStatus });
    res.json({data:listitem});
};


// _________________ DELETE

const remove = async (req, res) =>{
    await getOwnedItem(req);
    await listitemRepository.remove(req.params.id);
    res.json({message: "Serie quitada de tu lista"});
};


export default{
    create,
    getAll,
    getById,
    modify,
    remove
}