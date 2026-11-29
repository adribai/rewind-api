import Listitem from "../models/listitem.model.js";

// _________________ CREATE

const create= async(data)=>{
    const listitem= await Listitem.create(data);
    return listitem;
};



// _________________ READ

//-- lista de datos

const getAll = async()=>{
    const listitem=await Listitem.find();
    return listitem;
};


//-- dato individual

const getById = async(id)=>{
    const listitem=await Listitem.findById(id);
    return listitem;
};


//-- la lista de un usuario, con los datos de cada serie

const getByUser = async(userId)=>{
    const listitems=await Listitem.find({ user: userId }).populate("serie");
    return listitems;
};

//-- para comprobar que una serie no está ya en la lista

const getByUserAndSerie = async(userId, serieId)=>{
    const listitem=await Listitem.findOne({ user: userId, serie: serieId });
    return listitem;
};



// _________________ UPDATE

//-- dato completo

const update = async(id,data)=>{
    const {user,serie,listStatus,addedAt}=data;
    const listitem=await Listitem.findById(id);
    if(listitem){
        listitem.user=user;
        listitem.serie=serie;
        listitem.listStatus=listStatus;
        listitem.addedAt=addedAt;
        await listitem.save();
        return listitem;
    }else{
        return null;
    }
};

//-- dato individual

const modify=  async(id,data)=>{
    const {user,serie,listStatus,addedAt}=data;
    const listitem=await Listitem.findById(id);

    if(!listitem){
        return null;
    }
    listitem.user=user || listitem.user;
    listitem.serie=serie || listitem.serie;
    listitem.listStatus=listStatus || listitem.listStatus;
    listitem.addedAt=addedAt || listitem.addedAt;
    await listitem.save();
    return listitem;
};


// _________________ DELETE


const remove = async(id)=>{
    const listitem = await Listitem.findByIdAndDelete(id);
};


export default {
    create,
    getAll,
    getById,
    getByUser,
    getByUserAndSerie,
    update,
    modify,
    remove
};