import api from "./api";

export const saveBitacora = async (data) => {
    const response = await api.post("/Bitacora/saveBitacora", data);
    return response.data;
};

// Obtener bitácoras con filtros y paginación
export const getBitacoras = async (params = {}, signal) => {

    const response = await api.get("/Bitacora", {
        params,
        signal
    });

    return response.data;
};


// Eliminar bitácora
export const delBitacora = async (id) => {

    const response = await api.delete(`/Bitacora/${id}`);

    return response.data;
};