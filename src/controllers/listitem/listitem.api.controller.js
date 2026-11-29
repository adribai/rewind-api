import mongoose from "mongoose";
import ListitemRepository from "../../repositories/listitem.repositoy.js";

// _________________ CREATE

const create = async (req,res)=>{
    const listitem = await ListitemRepository.create(req.body);
    res.json({data:listitem});
};


// _________________ READ

//-- lista de datos

const getAll = async (req,res)=>{
    const listitems=await ListitemRepository.getAll();
    res.json({data:listitems});
};

//-- dato individual

const getById= async(req,res)=>{

    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const listitem= await ListitemRepository.getById(req.params.id);
        res.json({data:listitem});
    }
    res.json({Error:"No se pudo obtener la lista"});
};


// _________________ UPDATE

//-- dato completo

const update = async (req,res)=>{
     const isValid=mongoose.isValidObjectId(req.params.id);
     if(isValid){
        const listitem= await ListitemRepository.update(req.params.id);
        res.json({data:listitem});
    }
    res.json({Error:"No se pudo actualizar la lista"});
};

//-- dato individual

const modify = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const listitem= await ListitemRepository.modify(req.params.id);
        res.json({data:listitem});
    }
    res.json({Error:"No se pudo modificar la lista"});
};



// _________________ DELETE

const remove = async (req, res) =>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        await ListitemRepository.remove(req.params.id);
        res.json({message: "Lista eliminada"});
    }
    res.json({Error:"No se pudo eliminar la lista"});  
};


export default{
    create,
    getAll,
    getById,
    update,
    modify,
    remove
}

