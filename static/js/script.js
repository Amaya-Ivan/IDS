document.addEventListener('DOMContentLoaded', () => {

    // --- ELEMENTOS DEL DOM ---
    const loginForm = document.getElementById('login-form');
    const logoutBtn = document.getElementById('logout-btn');
    const navLinks = document.querySelectorAll('.nav-link');
    const moduleCards = document.querySelectorAll('.card');

    // Módulos
    const contentModules = {
        'presentacion': document.getElementById('presentacion-module'),
        'menu': document.getElementById('menu-module'),
        'pedidos': document.getElementById('pedidos-module'),
        'mesas': document.getElementById('mesas-module'),
        'facturacion': document.getElementById('facturacion-module'),
        'reportes': document.getElementById('reportes-module'),
        'welcome': document.getElementById('welcome-message')
    };

    // --- Elementos de Pedidos ---
    const crearPedidoBtn = document.getElementById('crear-pedido-btn');
    const modalNuevoPedido = document.getElementById('modal-nuevo-pedido');
    const cerrarModalPedidoBtn = document.getElementById('cerrar-modal-pedido');
    const nuevoPedidoForm = document.getElementById('nuevo-pedido-form');
    const menuProductosSelect = document.getElementById('menu-productos');
    const addProductoPedidoBtn = document.getElementById('add-producto-pedido-btn');
    const pedidoItemsList = document.getElementById('pedido-items-list');
    const pedidoTotalSpan = document.getElementById('pedido-total');
    const tablaPedidosContainer = document.getElementById('tabla-pedidos-container');

    // --- Elementos de Facturación ---
    const nuevaFacturaBtn = document.getElementById('nueva-factura-btn');
    const modalNuevaFactura = document.getElementById('modal-nueva-factura');
    const cerrarModalFacturaBtn = document.getElementById('cerrar-modal-factura');
    const nuevaFacturaForm = document.getElementById('nueva-factura-form');
    const pedidoSelect = document.getElementById('pedido-select');
    const metodoPagoSelect = document.getElementById('metodo-pago');
    const pedidoDetails = document.getElementById('pedido-details');
    const tablaFacturasContainer = document.getElementById('tabla-facturas-container');

    // --- Elementos del Modal de Factura Generada ---
    const modalFacturaGenerada = document.getElementById('modal-factura-generada');
    const cerrarModalFacturaGeneradaBtn = document.getElementById('cerrar-modal-factura-generada');
    const enviarFacturaBtn = document.getElementById('enviar-factura');
    const imprimirFacturaBtn = document.getElementById('imprimir-factura');
    const cerrarFacturaBtn = document.getElementById('cerrar-factura');

    // --- Elementos de Reportes ---
    const generarFacturaDiariaBtn = document.getElementById('generar-factura-diaria');
    const generarReporteMensualBtn = document.getElementById('generar-reporte-mensual');
    const modalFacturaDiaria = document.getElementById('modal-factura-diaria');
    const modalReporteMensual = document.getElementById('modal-reporte-mensual');
    const cerrarModalFacturaDiariaBtn = document.getElementById('cerrar-modal-factura-diaria');
    const cerrarModalReporteMensualBtn = document.getElementById('cerrar-modal-reporte-mensual');
    const imprimirFacturaDiariaBtn = document.getElementById('imprimir-factura-diaria');
    const imprimirReporteMensualBtn = document.getElementById('imprimir-reporte-mensual');
    const cerrarFacturaDiariaBtn = document.getElementById('cerrar-factura-diaria');
    const cerrarReporteMensualBtn = document.getElementById('cerrar-reporte-mensual');
    const historialVentasContainer = document.getElementById('historial-ventas-container');
    const fechaHistorialInput = document.getElementById('fecha-historial');
    const cargarHistorialFechaBtn = document.getElementById('cargar-historial-fecha');

    // --- Estado de la aplicación ---
    let menuItems = [];
    let currentPedidoItems = [];
    let pedidosSinFacturar = [];
    let facturaActual = null;
    let isCreatingFactura = false;
    let isCreatingPedido = false;


    // --- FUNCIONES DE LA INTERFAZ ---
    function showModule(moduleId) {
        Object.values(contentModules).forEach(module => module.classList.add('hidden'));
        const moduleToShow = contentModules[moduleId];
        if (moduleToShow) {
            moduleToShow.classList.remove('hidden');
        }
    }


    // --- LÓGICA DE LOGIN/LOGOUT ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;

            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (res.ok) {
                window.location.href = '/dashboard';
            } else {
                alert('Credenciales incorrectas.');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await fetch('/api/logout');
            window.location.href = '/login';
        });
    }


    // --- NAVEGACIÓN PRINCIPAL ---
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            const moduleId = link.dataset.module;
            if (moduleId) {
                showModule(moduleId);
                // Cargar el contenido del módulo correspondiente
                switch (moduleId) {
                    case 'menu':
                        loadMenuModule();
                        break;
                    case 'pedidos':
                        loadPedidosModule();
                        break;
                }
            } else {
                showModule('welcome');
            }
        });
    });

    moduleCards.forEach(card => {
        card.addEventListener('click', () => {
            const moduleId = card.dataset.module;
            showModule(moduleId);
            navLinks.forEach(link => {
                link.classList.toggle('active', link.dataset.module === moduleId);
            });
            // Cargar el contenido del módulo correspondiente
            switch (moduleId) {
                case 'menu':
                    loadMenuModule();
                    break;
                case 'pedidos':
                    loadPedidosModule();
                    break;
                case 'facturacion':
                    loadFacturacionModule();
                    break;
                case 'reportes':
                    loadReportesModule();
                    break;
            }
        });
    });


    // --- LÓGICA DEL MÓDULO DE MENÚ ---
    async function loadMenuModule() {
        try {
            const res = await fetch('/api/menu');
            if (!res.ok) throw new Error('Error al cargar el menú');
            const productos = await res.json();
            const tablaMenuContainer = document.getElementById('tabla-menu-container');
            let html = `<table><thead><tr><th>Nombre</th><th>Categoría</th><th>Precio</th></tr></thead><tbody>`;
            productos.forEach(p => {
                html += `<tr><td>${p.nombre}</td><td>${p.categoria}</td><td>$${p.precio.toFixed(2)}</td></tr>`;
            });
            html += `</tbody></table>`;
            tablaMenuContainer.innerHTML = html;
        } catch (error) {
            console.error('Error en loadMenuModule:', error);
            document.getElementById('tabla-menu-container').innerHTML = `<p>Error al cargar el menú.</p>`;
        }
    }


    // --- LÓGICA DEL MÓDULO DE PEDIDOS ---

    // Cargar y mostrar la tabla de pedidos
    async function loadPedidosModule() {
    try {
        const res = await fetch('/api/pedidos');
        if (!res.ok) throw new Error('Error al cargar los pedidos');
        const pedidos = await res.json();
        
        // <<< MODIFICADO: Añadido 'Descripción' a la cabecera de la tabla
        let html = `<table><thead><tr><th>ID</th><th>Cliente</th><th>Descripción</th><th>Total</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>`;
        
        pedidos.forEach(p => {
            const fechaFormateada = new Date(p.fecha).toLocaleString();
            html += `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.cliente || 'Consumidor Final'}</td>
                    
                    <td>${p.descripcion || 'Sin descripción'}</td>

                    <td>$${p.total.toFixed(2)}</td>
                    <td>${fechaFormateada}</td>
                    <td>
                        <button class="btn btn-delete" data-id="${p.id}">Eliminar</button>
                    </td>
                </tr>`;
        });
        html += `</tbody></table>`;
        tablaPedidosContainer.innerHTML = html;
    } catch (error) {
        console.error('Error en loadPedidosModule:', error);
        tablaPedidosContainer.innerHTML = `<p>Error al cargar los pedidos.</p>`;
    }
}

    // Abrir el modal para crear un nuevo pedido
    async function openNuevoPedidoModal() {
        currentPedidoItems = [];
        nuevoPedidoForm.reset();
        renderCurrentPedido();

        try {
            const res = await fetch('/api/menu');
            if (!res.ok) throw new Error('No se pudo cargar el menú para el pedido.');
            menuItems = await res.json();
            
            menuProductosSelect.innerHTML = menuItems
                .map(item => `<option value="${item.id}">${item.nombre} - $${item.precio.toFixed(2)}</option>`)
                .join('');
            
            modalNuevoPedido.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }
    
    // Añadir un producto a la lista del pedido actual
    function addProductoAlPedido() {
        const selectedId = parseInt(menuProductosSelect.value);
        const producto = menuItems.find(item => item.id === selectedId);

        if (producto) {
            currentPedidoItems.push(producto);
            renderCurrentPedido();
        }
    }
    
    // Renderizar la lista de items y el total en el modal
    function renderCurrentPedido() {
        pedidoItemsList.innerHTML = '';
        let total = 0;
        
        currentPedidoItems.forEach((item, index) => {
            const li = document.createElement('li');
            li.textContent = `${item.nombre} - $${item.precio.toFixed(2)}`;
            const removeBtn = document.createElement('button');
            removeBtn.textContent = 'Quitar';
            removeBtn.type = 'button';
            removeBtn.classList.add('btn-remove-item');
            removeBtn.onclick = () => {
                currentPedidoItems.splice(index, 1);
                renderCurrentPedido();
            };
            li.appendChild(removeBtn);
            pedidoItemsList.appendChild(li);
            total += item.precio;
        });

        pedidoTotalSpan.textContent = total.toFixed(2);
    }
    
    // Guardar el nuevo pedido
    async function handleSavePedido(e) {
        e.preventDefault();
        
        // Prevenir envíos duplicados
        if (isCreatingPedido) {
            return;
        }
        
        if (currentPedidoItems.length === 0) {
            alert('Debes agregar al menos un producto al pedido.');
            return;
        }

        isCreatingPedido = true;
        
        // Deshabilitar el botón para evitar doble clic
        const submitBtn = e.target.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creando...';
        }

        const cliente = document.getElementById('cliente-pedido').value;
        const total = currentPedidoItems.reduce((sum, item) => sum + item.precio, 0);

        const nuevoPedido = {
            cliente: cliente || 'Consumidor Final',
            items: currentPedidoItems.map(item => ({ id: item.id, nombre: item.nombre, precio: item.precio })),
            total: total
        };

        try {
            const res = await fetch('/api/pedidos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoPedido)
            });

            if (res.ok) {
                alert('¡Pedido creado con éxito!');
                modalNuevoPedido.classList.add('hidden');
                loadPedidosModule();
            } else {
                throw new Error('Error al crear el pedido.');
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        } finally {
            // Rehabilitar el botón y resetear el estado
            isCreatingPedido = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Guardar Pedido';
            }
        }
    }
    
    // Eliminar un pedido
    async function handleDeletePedido(pedidoId) {
        if (!confirm(`¿Estás seguro de que quieres eliminar el pedido #${pedidoId}?`)) {
            return;
        }

        try {
            const res = await fetch(`/api/pedidos/${pedidoId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                alert(`Pedido #${pedidoId} eliminado con éxito.`);
                loadPedidosModule();
            } else {
                throw new Error(`Error al eliminar el pedido #${pedidoId}.`);
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }


    // EVENT LISTENERS PARA PEDIDOS
    if (crearPedidoBtn) {
        crearPedidoBtn.addEventListener('click', openNuevoPedidoModal);
    }
    if (cerrarModalPedidoBtn) {
        cerrarModalPedidoBtn.addEventListener('click', () => modalNuevoPedido.classList.add('hidden'));
    }
    if (addProductoPedidoBtn) {
        addProductoPedidoBtn.addEventListener('click', addProductoAlPedido);
    }
    if (nuevoPedidoForm) {
        nuevoPedidoForm.addEventListener('submit', handleSavePedido);
    }
    if (tablaPedidosContainer) {
        tablaPedidosContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-delete')) {
                const pedidoId = e.target.dataset.id;
                handleDeletePedido(pedidoId);
            }
        });
    }


    // --- LÓGICA DEL MÓDULO DE MESAS (sin cambios) ---
    const mesasContainer = document.querySelector(".mesas-container");
    const modalReserva = document.getElementById("modal-reserva");
    const cerrarModalReserva = document.getElementById("cerrar-modal");
    const reservaForm = document.getElementById("reserva-form");
    const mesaNumeroSpan = document.getElementById("mesa-numero");

    if (mesasContainer && modalReserva && cerrarModalReserva && reservaForm && mesaNumeroSpan) {
        const cantidadMesas = 10;
        let mesasData = Array.from({ length: cantidadMesas }, (_, i) => ({
            numero: i + 1,
            estado: "libre",
            reserva: null
        }));

        function renderMesas() {
            mesasContainer.innerHTML = '';
            mesasData.forEach(data => {
                const mesa = document.createElement("div");
                mesa.classList.add("mesa", data.estado);
                mesa.textContent = data.numero;
                mesa.dataset.numero = data.numero;
                mesa.dataset.estado = data.estado;
                mesasContainer.appendChild(mesa);

                mesa.addEventListener("click", () => {
                    const currentMesa = mesasData.find(m => m.numero == data.numero);
                    if (currentMesa.estado === "libre") {
                        currentMesa.estado = "ocupada";
                    } else if (currentMesa.estado === "ocupada") {
                        currentMesa.estado = "reservada";
                        mesaNumeroSpan.textContent = currentMesa.numero;
                        modalReserva.classList.remove("hidden");
                    } else {
                        currentMesa.estado = "libre";
                        currentMesa.reserva = null;
                    }
                    renderMesas();
                });
            });
        }

        renderMesas();

        reservaForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const mesaNumero = mesaNumeroSpan.textContent;
            const currentMesa = mesasData.find(m => m.numero == mesaNumero);
            const datosReserva = {
                cliente: reservaForm.cliente.value,
                personas: reservaForm.personas.value,
                fecha: reservaForm.fecha.value,
                hora: reservaForm.hora.value,
                mesa: mesaNumero
            };
            currentMesa.reserva = datosReserva;
            alert(`Reserva creada para Mesa ${datosReserva.mesa} ✔`);
            reservaForm.reset();
            modalReserva.classList.add("hidden");
            renderMesas();
        });

        cerrarModalReserva.addEventListener("click", () => {
            const mesaNumero = mesaNumeroSpan.textContent;
            const currentMesa = mesasData.find(m => m.numero == mesaNumero);
            if (currentMesa && currentMesa.estado === "reservada" && !currentMesa.reserva) {
                currentMesa.estado = "libre";
            }
            modalReserva.classList.add("hidden");
            renderMesas();
        });
    }

    

    // --- LÓGICA DEL MÓDULO DE FACTURACIÓN ---

    // Cargar y mostrar la tabla de facturas
    async function loadFacturacionModule() {
        try {
            const res = await fetch('/api/facturas');
            if (!res.ok) throw new Error('Error al cargar las facturas');
            const facturas = await res.json();
            
            let html = `<table><thead><tr><th>ID</th><th>Pedido ID</th><th>Cliente</th><th>Total</th><th>Método Pago</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>`;
            
            if (facturas.length === 0) {
                html += `<tr><td colspan="7" style="text-align: center; color: var(--gray-text-light);">No hay facturas generadas</td></tr>`;
            } else {
                facturas.forEach(f => {
                    const fechaFormateada = new Date(f.fecha).toLocaleString();
                    html += `
                        <tr>
                            <td>${f.id}</td>
                            <td>${f.pedido_id}</td>
                            <td>${f.cliente || 'Consumidor Final'}</td>
                            <td>$${f.total.toFixed(2)}</td>
                            <td>${f.metodo_pago}</td>
                            <td>${fechaFormateada}</td>
                            <td>
                                <button class="btn btn-ver" data-id="${f.id}">Ver Factura</button>
                                <button class="btn btn-delete" data-id="${f.id}">Eliminar</button>
                            </td>
                        </tr>`;
                });
            }
            html += `</tbody></table>`;
            tablaFacturasContainer.innerHTML = html;
        } catch (error) {
            console.error('Error en loadFacturacionModule:', error);
            tablaFacturasContainer.innerHTML = `<p>Error al cargar las facturas.</p>`;
        }
    }

    // Abrir el modal para crear una nueva factura
    async function openNuevaFacturaModal() {
        try {
            // Cargar pedidos sin facturar
            const res = await fetch('/api/pedidos/sin-facturar');
            if (!res.ok) throw new Error('No se pudieron cargar los pedidos');
            pedidosSinFacturar = await res.json();
            
            // Limpiar y poblar el select de pedidos
            pedidoSelect.innerHTML = '<option value="">-- Selecciona un pedido --</option>';
            pedidosSinFacturar.forEach(pedido => {
                const option = document.createElement('option');
                option.value = pedido.id;
                option.textContent = `Pedido #${pedido.id} - ${pedido.cliente || 'Consumidor Final'} - $${pedido.total.toFixed(2)}`;
                pedidoSelect.appendChild(option);
            });

            if (pedidosSinFacturar.length === 0) {
                pedidoSelect.innerHTML = '<option value="">No hay pedidos sin facturar</option>';
                pedidoSelect.disabled = true;
            } else {
                pedidoSelect.disabled = false;
            }

            // Resetear formulario y ocultar detalles
            nuevaFacturaForm.reset();
            pedidoDetails.classList.add('hidden');
            
            modalNuevaFactura.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }

    // Mostrar detalles del pedido seleccionado
    function showPedidoDetails(pedidoId) {
        const pedido = pedidosSinFacturar.find(p => p.id == pedidoId);
        if (pedido) {
            document.getElementById('pedido-cliente').textContent = pedido.cliente || 'Consumidor Final';
            document.getElementById('pedido-descripcion').textContent = pedido.descripcion || 'Sin descripción';
            document.getElementById('pedido-total-factura').textContent = pedido.total.toFixed(2);
            pedidoDetails.classList.remove('hidden');
        } else {
            pedidoDetails.classList.add('hidden');
        }
    }

    // Guardar la nueva factura
    async function handleSaveFactura(e) {
        e.preventDefault();
        
        // Prevenir envíos duplicados
        if (isCreatingFactura) {
            return;
        }
        
        const pedidoId = pedidoSelect.value;
        const metodoPago = metodoPagoSelect.value;

        if (!pedidoId) {
            alert('Debes seleccionar un pedido.');
            return;
        }

        isCreatingFactura = true;
        
        // Deshabilitar el botón para evitar doble clic
        const submitBtn = e.target.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Generando...';
        }

        const nuevaFactura = {
            pedido_id: parseInt(pedidoId),
            metodo_pago: metodoPago
        };

        try {
            const res = await fetch('/api/facturas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevaFactura)
            });

            if (res.ok) {
                const facturaData = await res.json();
                modalNuevaFactura.classList.add('hidden');
                
                // Obtener los datos completos de la factura para mostrar
                await mostrarFacturaGenerada(facturaData.id);
                loadFacturacionModule();
            } else {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Error al generar la factura');
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        } finally {
            // Rehabilitar el botón y resetear el estado
            isCreatingFactura = false;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Generar Factura';
            }
        }
    }

    // Eliminar una factura
    async function handleDeleteFactura(facturaId) {
        if (!confirm(`¿Estás seguro de que quieres eliminar la factura #${facturaId}?`)) {
            return;
        }

        try {
            const res = await fetch(`/api/facturas/${facturaId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                alert(`Factura #${facturaId} eliminada con éxito.`);
                loadFacturacionModule();
            } else {
                throw new Error(`Error al eliminar la factura #${facturaId}.`);
            }
        } catch (error) {
            console.error(error);
            alert(error.message);
        }
    }

    // Mostrar la factura generada
    async function mostrarFacturaGenerada(facturaId) {
        try {
            // Obtener los datos de la factura
            const res = await fetch('/api/facturas');
            if (!res.ok) throw new Error('Error al cargar las facturas');
            const facturas = await res.json();
            
            const factura = facturas.find(f => f.id == facturaId);
            if (!factura) throw new Error('Factura no encontrada');

            facturaActual = factura;

            // Llenar los datos de la factura
            document.getElementById('factura-numero').textContent = factura.id;
            document.getElementById('factura-id').textContent = factura.id;
            document.getElementById('factura-fecha').textContent = new Date(factura.fecha).toLocaleDateString();
            document.getElementById('factura-cliente').textContent = factura.cliente || 'Consumidor Final';
            document.getElementById('factura-metodo-pago').textContent = factura.metodo_pago;

            // Calcular IVA y totales
            const subtotal = factura.total;
            const iva = subtotal * 0.16;
            const total = subtotal + iva;

            document.getElementById('factura-subtotal').textContent = subtotal.toFixed(2);
            document.getElementById('factura-iva').textContent = iva.toFixed(2);
            document.getElementById('factura-total').textContent = total.toFixed(2);

            // Obtener los productos del pedido
            const pedidoRes = await fetch('/api/pedidos');
            if (!pedidoRes.ok) throw new Error('Error al cargar los pedidos');
            const pedidos = await pedidoRes.json();
            
            const pedido = pedidos.find(p => p.id == factura.pedido_id);
            if (pedido) {
                // Parsear la descripción para agrupar productos
                const productos = pedido.descripcion.split(', ');
                const productosAgrupados = {};
                
                productos.forEach(producto => {
                    const [nombre, cantidad] = producto.split(' x');
                    const cantidadNum = parseInt(cantidad);
                    
                    if (productosAgrupados[nombre]) {
                        productosAgrupados[nombre] += cantidadNum;
                    } else {
                        productosAgrupados[nombre] = cantidadNum;
                    }
                });

                // Obtener precios de productos del menú
                const menuRes = await fetch('/api/menu');
                if (!menuRes.ok) throw new Error('Error al cargar el menú');
                const menuItems = await menuRes.json();

                const productosTable = document.getElementById('factura-productos');
                productosTable.innerHTML = '';

                Object.entries(productosAgrupados).forEach(([nombre, cantidad]) => {
                    // Buscar el precio del producto en el menú
                    const productoMenu = menuItems.find(p => p.nombre === nombre);
                    const precioUnitario = productoMenu ? productoMenu.precio : (subtotal / Object.values(productosAgrupados).reduce((a, b) => a + b, 0));
                    const subtotalProducto = (precioUnitario * cantidad).toFixed(2);

                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${nombre}</td>
                        <td>${cantidad}</td>
                        <td>$${precioUnitario.toFixed(2)}</td>
                        <td>$${subtotalProducto}</td>
                    `;
                    productosTable.appendChild(row);
                });
            }

            // Mostrar el modal
            modalFacturaGenerada.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert('Error al mostrar la factura: ' + error.message);
        }
    }

    // Enviar factura por email (simulado)
    function handleEnviarFactura() {
        if (!facturaActual) return;
        
        // Simular envío de email
        alert(`Factura #${facturaActual.id} enviada por email a ${facturaActual.cliente || 'Consumidor Final'}`);
    }

    // Imprimir factura
    function handleImprimirFactura() {
        if (!facturaActual) return;
        
        // Crear una ventana de impresión
        const ventanaImpresion = window.open('', '_blank');
        const facturaContent = document.querySelector('.factura-content').innerHTML;
        
        ventanaImpresion.document.write(`
            <html>
                <head>
                    <title>Factura #${facturaActual.id}</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        .empresa-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
                        .logo { font-size: 2em; }
                        .factura-titulo h1 { color: #e53935; font-size: 2em; margin: 0; }
                        .productos-table table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        .productos-table th, .productos-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        .productos-table th { background-color: #e53935; color: white; }
                        .totales { text-align: right; margin-top: 20px; }
                        .total-final { font-weight: bold; color: #e53935; font-size: 1.2em; }
                        .agradecimiento { text-align: center; margin-top: 30px; font-style: italic; }
                    </style>
                </head>
                <body>
                    ${facturaContent}
                </body>
            </html>
        `);
        
        ventanaImpresion.document.close();
        ventanaImpresion.print();
    }

    // Cerrar modal de factura
    function handleCerrarFactura() {
        modalFacturaGenerada.classList.add('hidden');
        facturaActual = null;
    }

    // Ver factura existente
    async function handleVerFactura(facturaId) {
        try {
            await mostrarFacturaGenerada(facturaId);
        } catch (error) {
            console.error(error);
            alert('Error al cargar la factura: ' + error.message);
        }
    }

    // --- LÓGICA DEL MÓDULO DE REPORTES ---

    // Cargar el módulo de reportes
    async function loadReportesModule() {
        try {
            inicializarFechaActual();
            await loadHistorialVentas(); // Cargar historial del día actual
            await loadEstadisticas();
        } catch (error) {
            console.error('Error en loadReportesModule:', error);
        }
    }

    // Cargar estadísticas
    async function loadEstadisticas() {
        try {
            const res = await fetch('/api/reportes/estadisticas');
            if (!res.ok) throw new Error('Error al cargar las estadísticas');
            const stats = await res.json();

            document.getElementById('pedidos-hoy').textContent = stats.pedidos_hoy;
            document.getElementById('pedidos-semana').textContent = stats.pedidos_semana;
            document.getElementById('pedidos-mes').textContent = stats.pedidos_mes;
            document.getElementById('ingresos-totales').textContent = `$${stats.ingresos_totales.toFixed(2)}`;
        } catch (error) {
            console.error('Error en loadEstadisticas:', error);
        }
    }

    // Cargar historial de ventas
    async function loadHistorialVentas(fecha = null) {
        try {
            let url = '/api/reportes/historial';
            if (fecha) {
                url += `?fecha=${fecha}`;
            }
            
            const res = await fetch(url);
            if (!res.ok) throw new Error('Error al cargar el historial');
            const historial = await res.json();

            let html = `<table><thead><tr><th>ID Pedido</th><th>Nombre Cliente</th><th>Método de Pago</th><th>Monto Final</th><th>Hora</th></tr></thead><tbody>`;
            
            if (historial.length === 0) {
                const fechaMostrar = fecha ? new Date(fecha).toLocaleDateString() : 'hoy';
                html += `<tr><td colspan="5" style="text-align: center; color: var(--gray-text-light);">No hay ventas registradas para ${fechaMostrar}</td></tr>`;
            } else {
                historial.forEach(venta => {
                    const horaFormateada = new Date(venta.fecha).toLocaleTimeString();
                    html += `
                        <tr>
                            <td>${venta.id_pedido}</td>
                            <td>${venta.nombre_cliente}</td>
                            <td>${venta.metodo_pago}</td>
                            <td>$${venta.monto_final.toFixed(2)}</td>
                            <td>${horaFormateada}</td>
                        </tr>`;
                });
            }
            html += `</tbody></table>`;
            historialVentasContainer.innerHTML = html;
        } catch (error) {
            console.error('Error en loadHistorialVentas:', error);
            historialVentasContainer.innerHTML = `<p>Error al cargar el historial de ventas.</p>`;
        }
    }

    // Cargar historial por fecha específica
    async function loadHistorialPorFecha() {
        const fecha = fechaHistorialInput.value;
        if (fecha) {
            await loadHistorialVentas(fecha);
        } else {
            await loadHistorialVentas(); // Cargar día actual
        }
    }

    // Inicializar fecha actual en el input
    function inicializarFechaActual() {
        const hoy = new Date();
        const fechaHoy = hoy.toISOString().split('T')[0]; // Formato YYYY-MM-DD
        fechaHistorialInput.value = fechaHoy;
    }

    // Generar factura diaria
    async function handleGenerarFacturaDiaria() {
        try {
            const res = await fetch('/api/reportes/ventas-diarias');
            if (!res.ok) throw new Error('Error al cargar las ventas diarias');
            const data = await res.json();

            // Llenar los datos del modal
            const fecha = new Date(data.fecha);
            document.getElementById('fecha-diaria').textContent = fecha.toLocaleDateString();
            document.getElementById('reporte-fecha-diaria').textContent = fecha.toLocaleDateString();
            document.getElementById('total-pedidos-diarios').textContent = data.total_pedidos;
            document.getElementById('total-pedidos-diario').textContent = data.total_pedidos;
            document.getElementById('ingresos-diarios').textContent = data.ingresos_dia.toFixed(2);

            // Llenar la tabla de ventas
            const tabla = document.getElementById('ventas-diarias-tabla');
            tabla.innerHTML = '';
            
            if (data.ventas.length === 0) {
                tabla.innerHTML = '<tr><td colspan="4" style="text-align: center;">No hay ventas registradas hoy</td></tr>';
            } else {
                data.ventas.forEach(venta => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${venta.id_pedido}</td>
                        <td>${venta.cliente}</td>
                        <td>${venta.metodo_pago}</td>
                        <td>$${venta.total.toFixed(2)}</td>
                    `;
                    tabla.appendChild(row);
                });
            }

            modalFacturaDiaria.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert('Error al generar la factura diaria: ' + error.message);
        }
    }

    // Generar reporte mensual
    async function handleGenerarReporteMensual() {
        try {
            const res = await fetch('/api/reportes/ventas-mensuales');
            if (!res.ok) throw new Error('Error al cargar las ventas mensuales');
            const data = await res.json();

            // Llenar los datos del modal
            document.getElementById('mes-reporte').textContent = data.mes;
            document.getElementById('periodo-mensual').textContent = data.periodo;
            document.getElementById('total-pedidos-mensuales').textContent = data.total_pedidos;
            document.getElementById('total-pedidos-mes').textContent = data.total_pedidos;
            document.getElementById('ingresos-mes').textContent = `$${data.ingresos_mes.toFixed(2)}`;

            // Llenar la tabla de productos vendidos
            const tabla = document.getElementById('productos-vendidos-tabla');
            tabla.innerHTML = '';
            
            if (data.productos_vendidos.length === 0) {
                tabla.innerHTML = '<tr><td colspan="3" style="text-align: center;">No hay productos vendidos este mes</td></tr>';
            } else {
                data.productos_vendidos.forEach(producto => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${producto.producto}</td>
                        <td>${producto.cantidad}</td>
                        <td>$${producto.ingresos.toFixed(2)}</td>
                    `;
                    tabla.appendChild(row);
                });
            }

            modalReporteMensual.classList.remove('hidden');
        } catch (error) {
            console.error(error);
            alert('Error al generar el reporte mensual: ' + error.message);
        }
    }

    // Imprimir factura diaria
    function handleImprimirFacturaDiaria() {
        const ventanaImpresion = window.open('', '_blank');
        const facturaContent = document.querySelector('#modal-factura-diaria .factura-content').innerHTML;
        
        ventanaImpresion.document.write(`
            <html>
                <head>
                    <title>Reporte Diario - ${document.getElementById('fecha-diaria').textContent}</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        .empresa-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
                        .logo { font-size: 2em; }
                        .factura-titulo h1 { color: #e53935; font-size: 2em; margin: 0; }
                        .productos-table table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        .productos-table th, .productos-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        .productos-table th { background-color: #e53935; color: white; }
                        .totales { text-align: right; margin-top: 20px; }
                        .total-final { font-weight: bold; color: #e53935; font-size: 1.2em; }
                    </style>
                </head>
                <body>
                    ${facturaContent}
                </body>
            </html>
        `);
        
        ventanaImpresion.document.close();
        ventanaImpresion.print();
    }

    // Imprimir reporte mensual
    function handleImprimirReporteMensual() {
        const ventanaImpresion = window.open('', '_blank');
        const facturaContent = document.querySelector('#modal-reporte-mensual .factura-content').innerHTML;
        
        ventanaImpresion.document.write(`
            <html>
                <head>
                    <title>Reporte Mensual - ${document.getElementById('mes-reporte').textContent}</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        .empresa-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
                        .logo { font-size: 2em; }
                        .factura-titulo h1 { color: #e53935; font-size: 2em; margin: 0; }
                        .productos-table table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        .productos-table th, .productos-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        .productos-table th { background-color: #e53935; color: white; }
                        .estadisticas-mensuales { margin: 20px 0; }
                        .stat-row { display: flex; justify-content: space-around; margin: 20px 0; }
                        .stat-item { text-align: center; }
                        .stat-number { font-size: 1.5em; font-weight: bold; color: #e53935; }
                    </style>
                </head>
                <body>
                    ${facturaContent}
                </body>
            </html>
        `);
        
        ventanaImpresion.document.close();
        ventanaImpresion.print();
    }

    // Cerrar modales de reportes
    function handleCerrarFacturaDiaria() {
        modalFacturaDiaria.classList.add('hidden');
    }

    function handleCerrarReporteMensual() {
        modalReporteMensual.classList.add('hidden');
    }

    // EVENT LISTENERS PARA FACTURACIÓN
    if (nuevaFacturaBtn) {
        nuevaFacturaBtn.addEventListener('click', openNuevaFacturaModal);
    }
    if (cerrarModalFacturaBtn) {
        cerrarModalFacturaBtn.addEventListener('click', () => modalNuevaFactura.classList.add('hidden'));
    }
    if (nuevaFacturaForm) {
        nuevaFacturaForm.addEventListener('submit', handleSaveFactura);
    }
    if (pedidoSelect) {
        pedidoSelect.addEventListener('change', (e) => {
            if (e.target.value) {
                showPedidoDetails(e.target.value);
            } else {
                pedidoDetails.classList.add('hidden');
            }
        });
    }
    if (tablaFacturasContainer) {
        tablaFacturasContainer.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-delete')) {
                const facturaId = e.target.dataset.id;
                handleDeleteFactura(facturaId);
            } else if (e.target.classList.contains('btn-ver')) {
                const facturaId = e.target.dataset.id;
                handleVerFactura(facturaId);
            }
        });
    }

    // EVENT LISTENERS PARA MODAL DE FACTURA GENERADA
    if (cerrarModalFacturaGeneradaBtn) {
        cerrarModalFacturaGeneradaBtn.addEventListener('click', handleCerrarFactura);
    }
    if (enviarFacturaBtn) {
        enviarFacturaBtn.addEventListener('click', handleEnviarFactura);
    }
    if (imprimirFacturaBtn) {
        imprimirFacturaBtn.addEventListener('click', handleImprimirFactura);
    }
    if (cerrarFacturaBtn) {
        cerrarFacturaBtn.addEventListener('click', handleCerrarFactura);
    }

    // EVENT LISTENERS PARA REPORTES
    if (generarFacturaDiariaBtn) {
        generarFacturaDiariaBtn.addEventListener('click', handleGenerarFacturaDiaria);
    }
    if (generarReporteMensualBtn) {
        generarReporteMensualBtn.addEventListener('click', handleGenerarReporteMensual);
    }
    if (cerrarModalFacturaDiariaBtn) {
        cerrarModalFacturaDiariaBtn.addEventListener('click', handleCerrarFacturaDiaria);
    }
    if (cerrarModalReporteMensualBtn) {
        cerrarModalReporteMensualBtn.addEventListener('click', handleCerrarReporteMensual);
    }
    if (imprimirFacturaDiariaBtn) {
        imprimirFacturaDiariaBtn.addEventListener('click', handleImprimirFacturaDiaria);
    }
    if (imprimirReporteMensualBtn) {
        imprimirReporteMensualBtn.addEventListener('click', handleImprimirReporteMensual);
    }
    if (cerrarFacturaDiariaBtn) {
        cerrarFacturaDiariaBtn.addEventListener('click', handleCerrarFacturaDiaria);
    }
    if (cerrarReporteMensualBtn) {
        cerrarReporteMensualBtn.addEventListener('click', handleCerrarReporteMensual);
    }
    if (cargarHistorialFechaBtn) {
        cargarHistorialFechaBtn.addEventListener('click', loadHistorialPorFecha);
    }
    if (fechaHistorialInput) {
        fechaHistorialInput.addEventListener('change', loadHistorialPorFecha);
    }

    
    showModule('welcome');
});