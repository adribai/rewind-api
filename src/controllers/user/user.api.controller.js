import userRepository from "../../repositories/user.repository.js";


// _________________ CREATE

const create = async (req,res)=>{
    const user = await userRepository.create(req.body);
    res.json({data:user});
};


// _________________ READ

//-- lista de datos

const getAll = async (req,res)=>{
    const users= await userRepository.getAll();
    res.json({data:users});
};

//-- dato individual

const getById = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const user= await userRepository.getById(req.params.id);
        res.json({data:user});
    }
    res.json({Error:"No se pudo obtener el usuario"});
};


// _________________ UPDATE

//-- dato completo

const update = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const user= await userRepository.update(req.params.id);
        res.json({data:user});
    }
    res.json({Error:"No se pudo actualizar el usuario"});
};

//-- dato individual

const modify = async (req,res)=>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        const user= await userRepository.modify(req.params.id);
        res.json({data:user});
    }
    res.json({Error:"No se pudo modificar el usuario"});
};


// _________________ DELETE

const remove = async (req, res) =>{
    const isValid=mongoose.isValidObjectId(req.params.id);
    if(isValid){
        await userRepository.remove(req.params.id);
        res.json({message: "Usuario eliminado"});
    }
    res.json({Error:"No se pudo eliminar el usuario"});  
};


export default{
    create,
    getAll,
    getById,
    update,
    modify,
    remove
}