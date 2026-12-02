
import { useEffect, useState } from "react";

import {delBitacora, getBitacoras} from "../../services/bitacoraService";

import "./Bitacoras.css";


const Bitacoras = () => {

    // =========================
    // ESTADOS
    // =========================

    const [bitacoras, setBitacoras] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [expandedId, setExpandedId] = useState(null);


    // =========================
    // FILTROS
    // =========================

    const [filterType, setFilterType] = useState("day");
    const [selectedDate, setSelectedDate] = useState(getFechaActual());
    const [numeroUnidadInput, setNumeroUnidadInput] = useState("");
    const [numeroUnidad, setNumeroUnidad] = useState(null);
    const timeSpan = [
        { label: "Por día", value: "day" },
        { label: "Últimos 7 días", value: "week" },
        { label: "Últimos 30 días", value: "month" },
        { label: "Por unidad", value: "unit" }
    ];


    // =========================
    // PAGINACIÓN
    // =========================

    const [page, setPage] = useState(1);
    const pageSize = 50;
    const [totalItems, setTotalItems] = useState(0);
    const totalPages = Math.ceil(totalItems / pageSize);


    // =========================
    // FECHA ACTUAL
    // =========================

    function getFechaActual() {
        const hoy = new Date();
        const year = hoy.getFullYear();
        const month = String(hoy.getMonth() + 1).padStart(2, "0");
        const day = String(hoy.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }


    // =========================
    // FORMATEAR FECHA
    // =========================

    const formatearFecha = (fecha) => {

        if (!fecha) return "-";

        const [date] = fecha.split("T");

        const [year, month, day] = date.split("-");

        return `${day}-${month}-${year}`;
    };


    // =========================
    // FORMATEAR HORA
    // =========================

    const formatearHora = (fecha) => {

        if (!fecha || fecha.startsWith("0001-01-01")) {
            return "-";
        }

        const time = fecha.split("T")[1];

        return time ? time.substring(0, 5) : "-";
    };


    // =========================
    // FORMATEAR COMBUSTIBLE
    // =========================

    const formatearCombustible = (nivel) => {

        const niveles = {
            0: "Empty",
            0.125: "1/8",
            0.25: "1/4",
            0.375: "3/8",
            0.5: "1/2",
            0.625: "5/8",
            0.75: "3/4",
            0.875: "7/8",
            1: "Full"
        };

        return niveles[nivel] ?? "-";
    };


    // =========================
    // AGREGAR DÍAS A UNA FECHA
    // =========================

    const agregarDias = (fecha, dias) => {

        const resultado = new Date(
            `${fecha}T00:00:00`
        );

        resultado.setDate(resultado.getDate() + dias);

        const year = resultado.getFullYear();

        const month = String(resultado.getMonth() + 1).padStart(2, "0");

        const day = String(resultado.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };


    // =========================
    // CONSTRUIR PARÁMETROS
    // =========================

    const getFilterParams = () => {

        const params = {
            page,
            pageSize
        };


        // POR DÍA

        if (filterType === "day") {

            params.fechaInicio = selectedDate;

            params.fechaFin = agregarDias(selectedDate, 1);

        }


        // ÚLTIMOS 7 DÍAS

        if (filterType === "week") {

            const hoy = getFechaActual();

            params.fechaInicio = agregarDias(hoy, -6);

            params.fechaFin = agregarDias(hoy, 1);

        }


        // ÚLTIMOS 30 DÍAS

        if (filterType === "month") {

            const hoy = getFechaActual();

            params.fechaInicio = agregarDias(hoy, -29);

            params.fechaFin = agregarDias(hoy, 1);

        }


        // POR UNIDAD

        if (filterType === "unit") {

            params.numeroUnidad = numeroUnidad;

        }

        return params;
    };


    // =========================
    // CARGAR BITÁCORAS
    // =========================

    useEffect(() => {

        // No consultar si el filtro por unidad todavía no tiene número.
        if (filterType === "unit" && numeroUnidad === null) {

            setBitacoras([]);

            setTotalItems(0);

            setLoading(false);

            setError("");

            return;
        }


        const controller = new AbortController();


        const cargarBitacoras = async () => {

            try {

                setLoading(true);

                setError("");

                const params = getFilterParams();

                const data = await getBitacoras(
                    params,
                    controller.signal
                );


                // Respuesta paginada esperada del backend

                setBitacoras(data.items ?? []);

                setTotalItems(data.totalItems ?? 0);


            } catch (error) {

                // Ignorar peticiones canceladas

                if (
                    error.name === "CanceledError" ||
                    error.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "Error al obtener las bitácoras:",
                    error
                );

                setBitacoras([]);

                setTotalItems(0);

                setError(
                    "No se pudieron obtener las bitácoras."
                );


            } finally {

                if (!controller.signal.aborted) {
                    setLoading(false);
                }

            }

        };


        cargarBitacoras();


        // Cancelar petición anterior al cambiar filtros o página

        return () => {
            controller.abort();
        };


    }, [
        filterType,
        selectedDate,
        numeroUnidad,
        page
    ]);


    // =========================
    // CAMBIAR FILTRO
    // =========================

    const handleFilterChange = (e) => {

        setFilterType(e.target.value);

        setPage(1);

        setExpandedId(null);

        if (e.target.value !== "unit") {
            setNumeroUnidad(null);
        }

    };


    // =========================
    // BUSCAR UNIDAD
    // =========================

    const buscarUnidad = (e) => {

        e.preventDefault();

        const numero = numeroUnidadInput.trim();

        if (numero === "" || !/^\d+$/.test(numero)) {
            setError("Ingresa un número de unidad válido.");
            return;
        }

        setError("");

        setNumeroUnidad(Number(numero));

        setPage(1);

        setExpandedId(null);

    };


    // =========================
    // ELIMINAR BITÁCORA
    // =========================

    const eliminarBitacora = async (id) => {

        const confirmar = window.confirm(
            "¿Estás seguro de que deseas eliminar esta bitácora?"
        );

        if (!confirmar) return;


        try {

            await delBitacora(id);

            setBitacoras((actuales) =>
                actuales.filter((bitacora) => bitacora.id !== id)
            );

            setTotalItems((actual) => Math.max(0, actual - 1));

            setExpandedId(null);


            // Si eliminamos el último registro de una página,
            // retroceder a la página anterior.

            if (bitacoras.length === 1 && page > 1) {

                setPage((actual) => actual - 1);

            }

        } catch (error) {

            console.error(
                "No se pudo eliminar la bitácora:",
                error
            );

            setError("No se pudo eliminar la bitácora.");

        }

    };


    // =========================
    // EXPANDIR TARJETA
    // =========================

    const toggleDetails = (id) => {

        setExpandedId(
            expandedId === id ? null : id
        );

    };


    // =========================
    // CAMBIAR PÁGINA
    // =========================

    const cambiarPagina = (nuevaPagina) => {

        if (
            nuevaPagina < 1 ||
            nuevaPagina > totalPages
        ) {
            return;
        }

        setPage(nuevaPagina);

        setExpandedId(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    };


    // =========================
    // RENDERIZADO
    // =========================

    return (

        <div className="bitacoras-container">


            {/* ========================= */}
            {/* HEADER                    */}
            {/* ========================= */}

            <div className="bitacoras-header">

                <h1>Bitácoras</h1>


                {/* FILTROS */}

                <div className="bitacoras-filters">

                    <select
                        name="filterType"
                        id="filterType"
                        value={filterType}
                        onChange={handleFilterChange}
                    >

                        {timeSpan.map((time) => (

                            <option
                                key={time.value}
                                value={time.value}
                            >
                                {time.label}
                            </option>

                        ))}

                    </select>


                    {/* FILTRO POR FECHA */}

                    {filterType === "day" && (

                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => {
                                setSelectedDate(e.target.value);
                                setPage(1);
                            }}
                        />

                    )}


                    {/* FILTRO POR UNIDAD */}

                    {filterType === "unit" && (

                        <form
                            className="unit-search"
                            onSubmit={buscarUnidad}
                        >

                            <input
                                type="number"
                                min="1"
                                step="1"
                                placeholder="Número de unidad"
                                value={numeroUnidadInput}
                                onChange={(e) =>
                                    setNumeroUnidadInput(e.target.value)
                                }
                            />

                            <button type="submit">
                                Buscar
                            </button>

                        </form>

                    )}

                </div>


                <span className="bitacoras-count">

                    {totalItems} registros

                </span>

            </div>


            {/* ========================= */}
            {/* ERROR                     */}
            {/* ========================= */}

            {error && (

                <div className="status-message error">
                    {error}
                </div>

            )}


            {/* ========================= */}
            {/* LOADING                   */}
            {/* ========================= */}

            {loading ? (

                <div className="status-message">
                    Cargando bitácoras...
                </div>

            ) : (

                <>

                    {/* ========================= */}
                    {/* SIN RESULTADOS            */}
                    {/* ========================= */}

                    {bitacoras.length === 0 && !error ? (

                        <div className="status-message">
                            No hay bitácoras para esta consulta.
                        </div>

                    ) : (

                        <>


                            {/* ========================= */}
                            {/* DESKTOP                   */}
                            {/* ========================= */}

                            <div className="desktop-table">

                                <div className="table-container">

                                    <table>

                                        <thead>

                                            <tr>
                                                <th>Unidad</th>
                                                <th>Fecha</th>
                                                <th>Hora encendido</th>
                                                <th>Combustible</th>
                                                <th>Temp. inicial</th>
                                                <th>Temp. final</th>
                                            </tr>

                                        </thead>


                                        <tbody>

                                            {bitacoras.map((bitacora) => (

                                                <tr key={bitacora.id}>

                                                    <td>
                                                        {bitacora.numeroUnidad}
                                                    </td>

                                                    <td>
                                                        {formatearFecha(bitacora.fecha)}
                                                    </td>

                                                    <td>
                                                        {formatearHora(bitacora.horaEncendido)}
                                                    </td>

                                                    <td>
                                                        {formatearCombustible(bitacora.nivelCombustible)}
                                                    </td>

                                                    <td>
                                                        {bitacora.tempInicial} °C
                                                    </td>

                                                    <td>
                                                        {bitacora.tempFinal} °C
                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            </div>


                            {/* ========================= */}
                            {/* MÓVIL                     */}
                            {/* ========================= */}

                            <div className="mobile-list">

                                {bitacoras.map((bitacora) => {

                                    const isExpanded =
                                        expandedId === bitacora.id;

                                    return (

                                        <div
                                            className={`bitacora-card ${
                                                isExpanded ? "expanded" : ""
                                            }`}
                                            key={bitacora.id}
                                        >

                                            {/* RESUMEN */}

                                            <button
                                                type="button"
                                                className="bitacora-summary"
                                                onClick={() =>
                                                    toggleDetails(bitacora.id)
                                                }
                                            >

                                                <div className="summary-main">

                                                    <span className="unidad">
                                                        Unidad {bitacora.numeroUnidad}
                                                    </span>

                                                    <span className="fecha-hora">

                                                        {formatearFecha(bitacora.fecha)}

                                                        {" · "}

                                                        {formatearHora(bitacora.horaEncendido)}

                                                    </span>

                                                    <span className="temperaturas">

                                                        {bitacora.tempInicial}
                                                        {" °C → "}
                                                        {bitacora.tempFinal}
                                                        {" °C"}

                                                    </span>

                                                </div>


                                                <span className="arrow">
                                                    {isExpanded ? "⌃" : "›"}
                                                </span>

                                            </button>


                                            {/* DETALLES */}

                                            {isExpanded && (

                                                <>

                                                    <div className="bitacora-details">

                                                        <div className="detail-row">
                                                            <span>Fecha</span>
                                                            <strong>
                                                                {formatearFecha(bitacora.fecha)}
                                                            </strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Número de bitácora</span>
                                                            <strong>{bitacora.id}</strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Hora de encendido</span>
                                                            <strong>
                                                                {formatearHora(bitacora.horaEncendido)}
                                                            </strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Combustible</span>
                                                            <strong>
                                                                {formatearCombustible(bitacora.nivelCombustible)}
                                                            </strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Temperatura inicial</span>
                                                            <strong>
                                                                {bitacora.tempInicial} °C
                                                            </strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Temperatura final</span>
                                                            <strong>
                                                                {bitacora.tempFinal} °C
                                                            </strong>
                                                        </div>

                                                        <div className="detail-row">
                                                            <span>Horas del motor</span>
                                                            <strong>
                                                                {bitacora.horasMotor ?? "-"}
                                                            </strong>
                                                        </div>

                                                    </div>


                                                    {/* ACCIONES */}

                                                    <div className="bitacora-actions">

                                                        <button
                                                            type="button"
                                                            className="action-delete"
                                                            onClick={() =>
                                                                eliminarBitacora(bitacora.id)
                                                            }
                                                        >
                                                            Eliminar
                                                        </button>

                                                    </div>

                                                </>

                                            )}

                                        </div>

                                    );

                                })}

                            </div>


                        </>

                    )}


                    {/* ========================= */}
                    {/* PAGINACIÓN                */}
                    {/* ========================= */}

                    {totalPages > 1 && (

                        <div className="bitacoras-pagination">

                            <button
                                type="button"
                                disabled={page === 1 || loading}
                                onClick={() => cambiarPagina(page - 1)}
                            >
                                Anterior
                            </button>


                            <span>
                                Página {page} de {totalPages}
                            </span>


                            <button
                                type="button"
                                disabled={page >= totalPages || loading}
                                onClick={() => cambiarPagina(page + 1)}
                            >
                                Siguiente
                            </button>

                        </div>

                    )}

                </>

            )}

        </div>

    );

};

export default Bitacoras;
