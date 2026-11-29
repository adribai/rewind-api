import mongoose from "mongoose";
import serieRepository from "../../repositories/serie.repository.js";
import { HttpError } from "../../utils/HttpError.js";

const checkId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new HttpError(400, "El id no es válido");
    }
};

// Solo se aceptan estos campos del body (así nadie puede colar "available" ni "_id")
const pickSerieData = (body) => {
    const { serieTitle, serieGenre, serieSinopsis, serieYear, seasons } = body;
    return { serieTitle, serieGenre, serieSinopsis, serieYear, seasons };
};


// _________________ CREATE

const create = async (req,res)=>{
    const serie = await serieRepository.create(pickSerieData(req.body));
    res.status(201).json({data:serie});
};


// _________________ READ

//-- lista de datos (solo las series disponibles, lo filtra el repositorio)

const getAll = async (req,res)=>{
    const series=await serieRepository.getAll();
    res.json({data:series});
};

//-- dato individual

const getById= async(req,res)=>{
    checkId(req.params.id);
    const serie= await serieRepository.getById(req.params.id);
    if(!serie || !serie.available){
        throw new HttpError(404, "La serie no existe");
    }
    res.json({data:serie});
};


// _________________ UPDATE

//-- dato completo

const update = async (req,res)=>{
    checkId(req.params.id);
    const serie= await serieRepository.update(req.params.id, pickSerieData(req.body));
    if(!serie){
        throw new HttpError(404, "La serie no existe");
    }
    res.json({data:serie});
};

//-- dato individual

const modify = async (req,res)=>{
    checkId(req.params.id);
    const serie= await serieRepository.modify(req.params.id, pickSerieData(req.body));
    if(!serie){
        throw new HttpError(404, "La serie no existe");
    }
    res.json({data:serie});
};


// _________________ DELETE (borrado lógico: available = false)

const remove = async (req, res) =>{
    checkId(req.params.id);
    const serie = await serieRepository.getById(req.params.id);
    if(!serie || !serie.available){
        throw new HttpError(404, "La serie no existe");
    }
    await serieRepository.remove(req.params.id);
    res.json({message: "Serie eliminada del catálogo"});
};


export default{
    create,
    getAll,
    getById,
    update,
    modify,
    remove
}