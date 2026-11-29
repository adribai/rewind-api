import mongoose from "mongoose";
import serieRepository from "../../repositories/serie.repository.js"


// _________________ CREATE

const create = async (req,res)=>{
    const serie = await serieRepository.create(req.body);
    res.json({data:serie});
};


// _________________ READ

//-- lista de datos

const getAll = async (req,res)=>{
    const series=await serieRepository.getAll();
    res.json({data:series});
};

//-- dato individual

const getById= async(req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const serie= await serieRepository.getById(req.params.id);
        res.json({data:serie});
    }
    res.json({Error:"No se pudo obtener la serie"});  
};


// _________________ UPDATE

//-- dato completo

const update = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const serie= await serieRepository.update(req.params.id,req.body);
        res.json({data:serie});
    }
    res.json({Error:"No se pudo actualizar la serie"}); 
};

//-- dato individual

const modify = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const serie= await serieRepository.modify(req.params.id,req.body);
        res.json({data:serie});
    }
    res.json({Error:"No se pudo modificar la serie"});  
};



// _________________ DELETE

const remove = async (req, res) =>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        await serieRepository.remove(req.params.id);
        res.json({message: "Serie eliminada"});
    }
    res.json({Error:"No se pudo eliminar la serie"});
};


export default{
    create,
    getAll,
    getById,
    update,
    modify,
    remove
}



