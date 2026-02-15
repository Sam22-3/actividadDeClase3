/**
 * ============================================
 * SISTEMA DE GESTIÓN DE INVENTARIO
 * ============================================
 * 
 * Aplicación completa de gestión de inventario
 * para canasta familiar con dos roles:
 * - Administrador: Control total
 * - Empleado: Registrar movimientos
 * 
 * Tecnologías: HTML5, CSS3, JavaScript Vanilla,
 * Bootstrap 5, FontAwesome, LocalStorage
 * 
 * Autor: Sistema de Inventario
 * Fecha: 2026
 */

// ============================================
// CONFIGURACIÓN INICIAL Y VARIABLES GLOBALES
// ============================================

// Objeto global que almacena el estado de la aplicación
const appState = {
    // Usuario actualmente autenticado
    currentUser: null,
    
    // Rol del usuario: 'admin' o 'employee'
    userRole: null,
    
    // Array que contiene todos los productos del inventario
    products: [],
    
    // Array que contiene el historial de todos los movimientos
    movements: [],
    
    // Array que contiene todos los empleados registrados
    employees: [],
    
    // Array que contiene todas las categorías disponibles
    categories: [
        { id: 1, name: 'lácteos', description: 'Productos lácteos y derivados', color: '#FFD700' },
        { id: 2, name: 'proteínas', description: 'Carnes y proteínas', color: '#FF6B6B' },
        { id: 3, name: 'harinas', description: 'Harinas y granos procesados', color: '#C7A167' },
        { id: 4, name: 'verduras', description: 'Verduras frescas', color: '#51CF66' },
        { id: 5, name: 'frutas', description: 'Frutas frescas', color: '#FF8DA1' },
        { id: 6, name: 'bebidas', description: 'Bebidas variadas', color: '#74C0FC' },
        { id: 7, name: 'granos', description: 'Granos y legumbres', color: '#B5B76D' },
        { id: 8, name: 'condimentos', description: 'Especias y condimentos', color: '#D2691E' }
    ],
    
    // Producto siendo editado (null si no hay edición en curso)
    editingProductId: null,
    
    // Empleado siendo editado
    editingEmployeeId: null,
    
    // Categoría siendo editada
    editingCategoryId: null
};

// IDs para LocalStorage
const STORAGE_KEYS = {
    PRODUCTS: 'inventario_productos',
    MOVEMENTS: 'inventario_movimientos',
    EMPLOYEES: 'inventario_empleados',
    CATEGORIES: 'inventario_categorias',
    LAST_PRODUCT_ID: 'inventario_ultimo_id_producto',
    LAST_EMPLOYEE_ID: 'inventario_ultimo_id_empleado',
    LAST_CATEGORY_ID: 'inventario_ultimo_id_categoria'
};

// ============================================
// INICIALIZACIÓN DE LA APLICACIÓN
// ============================================

/**
 * Función que se ejecuta cuando el DOM está completamente cargado
 * Configura todos los event listeners y inicializa la aplicación
 */
document.addEventListener('DOMContentLoaded', function() {
    // Cargar datos del localStorage
    loadDataFromLocalStorage();
    
    // Configurar event listeners para el formulario de login
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Configurar event listeners para el logout
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Configurar event listeners para formularios de productos (Admin)
    document.getElementById('productForm').addEventListener('submit', handleSaveProduct);
    
    // Configurar event listeners para movimientos (Empleado)
    document.getElementById('entryForm').addEventListener('submit', handleProductEntry);
    document.getElementById('exitForm').addEventListener('submit', handleProductExit);
    
    // Configurar event listeners para empleados (Admin)
    document.getElementById('employeeForm').addEventListener('submit', handleSaveEmployee);
    
    // Configurar event listeners para categorías (Admin)
    document.getElementById('categoryForm').addEventListener('submit', handleSaveCategory);
    
    // Configurar búsqueda y filtros
    document.getElementById('searchInput').addEventListener('input', filterInventory);
    document.getElementById('historyFilter').addEventListener('change', filterHistory);
    document.getElementById('exportHistoryBtn').addEventListener('click', exportHistoryAsCSV);
    
    // Configurar botones de reset/cancelación
    document.getElementById('resetBtn').addEventListener('click', cancelEdit);
    document.getElementById('employeeResetBtn').addEventListener('click', cancelEmployeeEdit);
    document.getElementById('categoryResetBtn').addEventListener('click', cancelCategoryEdit);
    
    // Cargar datos iniciales en select de productos
    populateProductSelects();
    populateProductsTable();
    populateInventoryTable();
});

// ============================================
// FUNCIONES DE AUTENTICACIÓN
// ============================================

/**
 * Maneja el evento de login del usuario
 * Valida usuario y contraseña
 * - Admin: usuario="admin", contraseña="admin123"
 * - Empleado: solo ingresa su nombre de usuario
 * 
 * @param {Event} e - Evento del formulario
 */
function handleLogin(e) {
    e.preventDefault();
    
    // Obtener valores del formulario
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    // Validación básica
    if (!username) {
        showAlert('Error', 'Por favor ingresa un nombre de usuario');
        return;
    }
    
    // Verificar si es administrador
    if (username.toLowerCase() === 'admin') {
        // Admin debe proporcionar contraseña correcta
        if (password !== 'admin123') {
            showAlert('Error', 'Contraseña incorrecta');
            return;
        }
        appState.userRole = 'admin';
        appState.currentUser = 'Administrador';
    } else {
        // Validar que sea un empleado existente
        const employee = appState.employees.find(emp => emp.username === username);
        
        if (!employee) {
            showAlert('Error', 'Empleado no encontrado');
            return;
        }
        
        if (employee.status !== 'activo') {
            showAlert('Error', `El acceso del empleado "${username}" ha sido desactivado. Contacta al administrador`);
            return;
        }
        
        appState.userRole = 'employee';
        appState.currentUser = employee.name;
    }
    
    // Cambiar interfaz según el rol
    switchToMainScreen();
    updateUIBasedOnRole();
    
    // Limpiar formulario
    document.getElementById('loginForm').reset();
}

/**
 * Maneja el evento de logout del usuario
 * Regresa a la pantalla de login y limpia los datos de sesión
 */
function handleLogout() {
    // Confirmar logout
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    document.getElementById('alertTitle').textContent = 'Confirmar Cierre de Sesión';
    document.getElementById('alertMessage').innerHTML = '¿Estás seguro de que deseas cerrar sesión?';
    
    document.getElementById('alertConfirm').onclick = function() {
        // Volver a pantalla de login
        document.getElementById('mainScreen').style.display = 'none';
        document.getElementById('loginScreen').style.display = 'flex';
        
        // Limpiar estado
        appState.currentUser = null;
        appState.userRole = null;
        appState.editingProductId = null;
        
        modal.hide();
    };
    
    modal.show();
}

/**
 * Cambia de la pantalla de login a la pantalla principal
 */
function switchToMainScreen() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('mainScreen').style.display = 'block';
    
    // Mostrar información del usuario en la barra superior
    document.getElementById('userNameDisplay').textContent = appState.currentUser;
    document.getElementById('userRoleDisplay').textContent = 
        appState.userRole === 'admin' ? 'Administrador' : 'Empleado';
}

/**
 * Actualiza la interfaz según el rol del usuario
 * Muestra/oculta las secciones correspondientes a cada rol
 */
function updateUIBasedOnRole() {
    const isAdmin = appState.userRole === 'admin';
    
    // Mostrar/ocultar tabs según el rol
    document.getElementById('movementsTabContainer').style.display = isAdmin ? 'none' : 'block';
    document.getElementById('productsTabContainer').style.display = isAdmin ? 'block' : 'none';
    document.getElementById('historyTabContainer').style.display = isAdmin ? 'block' : 'none';
    document.getElementById('statsTabContainer').style.display = isAdmin ? 'block' : 'none';
    document.getElementById('employeesTabContainer').style.display = isAdmin ? 'block' : 'none';
    document.getElementById('categoriesTabContainer').style.display = isAdmin ? 'block' : 'none';
    
    // Actualizar tablas y datos
    if (isAdmin) {
        updateStatistics();
        populateEmployeesTable();
        populateCategoriesTable();
    } else {
        // Para empleado, asegurar que pueda ver el inventario
        populateInventoryTable();
    }
}

// ============================================
// FUNCIONES DE GESTIÓN DE PRODUCTOS (CRUD)
// ============================================

/**
 * Maneja el guardado de un producto (crear o editar)
 * Valida los datos y guarda en el estado y localStorage
 * 
 * @param {Event} e - Evento del formulario
 */
function handleSaveProduct(e) {
    e.preventDefault();
    
    // Obtener valores del formulario
    const productId = document.getElementById('productId').value;
    const name = document.getElementById('productName').value.trim();
    const category = document.getElementById('productCategory').value;
    const quantity = parseInt(document.getElementById('productQuantity').value);
    const unit = document.getElementById('productUnit').value;
    const minStock = parseInt(document.getElementById('productMinStock').value);
    const price = parseFloat(document.getElementById('productPrice').value);
    const description = document.getElementById('productDescription').value.trim();
    
    // Validaciones
    if (!name || !category || isNaN(quantity) || !unit || isNaN(minStock) || isNaN(price)) {
        alert('Por favor completa todos los campos correctamente');
        return;
    }
    
    if (quantity < 0 || minStock < 0 || price < 0) {
        alert('Las cantidades y precios no pueden ser negativos');
        return;
    }
    
    // Si es edición
    if (productId) {
        const productIndex = appState.products.findIndex(p => p.id == productId);
        if (productIndex !== -1) {
            // Registrar movimiento de edición
            const oldQuantity = appState.products[productIndex].quantity;
            
            // Actualizar producto
            appState.products[productIndex] = {
                id: parseInt(productId),
                name,
                category,
                quantity,
                unit,
                minStock,
                price,
                description,
                createdAt: appState.products[productIndex].createdAt
            };
            
            // Registrar en historial
            addMovement({
                type: 'edición',
                productId: parseInt(productId),
                productName: name,
                quantity: 0,
                details: `Stock anterior: ${oldQuantity}, Stock nuevo: ${quantity}`
            });
            
            showAlert('Éxito', 'Producto actualizado correctamente');
            cancelEdit();
        }
    } else {
        // Crear nuevo producto
        const newProductId = getNextProductId();
        
        const newProduct = {
            id: newProductId,
            name,
            category,
            quantity,
            unit,
            minStock,
            price,
            description,
            createdAt: new Date().toISOString()
        };
        
        appState.products.push(newProduct);
        
        // Registrar en historial
        addMovement({
            type: 'creación',
            productId: newProductId,
            productName: name,
            quantity: quantity,
            details: `Producto nuevo creado con ${quantity} ${unit}`
        });
        
        showAlert('Éxito', 'Producto creado correctamente');
    }
    
    // Guardar en localStorage
    saveDataToLocalStorage();
    
    // Limpiar formulario y actualizar tablas
    document.getElementById('productForm').reset();
    populateProductsTable();
    populateInventoryTable();
    populateProductSelects();
}

/**
 * Carga un producto en el formulario para editarlo
 * 
 * @param {number} productId - ID del producto a editar
 */
function editProduct(productId) {
    const product = appState.products.find(p => p.id === productId);
    
    if (!product) return;
    
    // Marcar como editando
    appState.editingProductId = productId;
    
    // Llenar formulario
    document.getElementById('productId').value = product.id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productQuantity').value = product.quantity;
    document.getElementById('productUnit').value = product.unit;
    document.getElementById('productMinStock').value = product.minStock;
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productDescription').value = product.description;
    
    // Actualizar títulos y botones
    document.getElementById('formTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Producto';
    document.getElementById('submitBtnText').textContent = 'Actualizar Producto';
    document.getElementById('resetBtn').style.display = 'inline-block';
    
    // Scroll al formulario
    document.getElementById('productForm').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Cancela la edición de un producto
 */
function cancelEdit() {
    appState.editingProductId = null;
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('formTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Crear Nuevo Producto';
    document.getElementById('submitBtnText').textContent = 'Crear Producto';
    document.getElementById('resetBtn').style.display = 'none';
}

/**
 * Elimina un producto del inventario
 * Solo disponible para administradores
 * 
 * @param {number} productId - ID del producto a eliminar
 */
function deleteProduct(productId) {
    const product = appState.products.find(p => p.id === productId);
    
    if (!product) return;
    
    // Mostrar confirmación
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    document.getElementById('alertTitle').textContent = 'Confirmar Eliminación';
    document.getElementById('alertMessage').innerHTML = 
        `¿Estás seguro de que deseas eliminar el producto "${product.name}"? Esta acción no se puede deshacer.`;
    
    document.getElementById('alertConfirm').onclick = function() {
        // Encontrar y eliminar el producto
        const index = appState.products.findIndex(p => p.id === productId);
        
        if (index !== -1) {
            const deletedProduct = appState.products[index];
            appState.products.splice(index, 1);
            
            // Registrar en historial
            addMovement({
                type: 'eliminación',
                productId: productId,
                productName: deletedProduct.name,
                quantity: 0,
                details: 'Producto eliminado del inventario'
            });
            
            // Guardar y actualizar UI
            saveDataToLocalStorage();
            populateProductsTable();
            populateInventoryTable();
            populateProductSelects();
            
            showAlert('Éxito', 'Producto eliminado correctamente');
            modal.hide();
        }
    };
    
    modal.show();
}

// ============================================
// FUNCIONES DE MOVIMIENTOS DE INVENTARIO
// ============================================

/**
 * Registra una entrada de productos (compra)
 * Aumenta el stock del producto y registra el movimiento
 * 
 * @param {Event} e - Evento del formulario
 */
function handleProductEntry(e) {
    e.preventDefault();
    
    // Obtener valores
    const productId = parseInt(document.getElementById('entryProduct').value);
    const quantity = parseInt(document.getElementById('entryQuantity').value);
    const notes = document.getElementById('entryNotes').value.trim();
    
    // Validar
    if (!productId || !quantity || quantity <= 0) {
        alert('Por favor completa los campos correctamente');
        return;
    }
    
    // Encontrar producto
    const product = appState.products.find(p => p.id === productId);
    if (!product) {
        alert('Producto no encontrado');
        return;
    }
    
    // Registrar movimiento ANTES de actualizar stock
    addMovement({
        type: 'entrada',
        productId: productId,
        productName: product.name,
        quantity: quantity,
        details: notes || 'Entrada de producto'
    });
    
    // Aumentar stock
    product.quantity += quantity;
    
    // Guardar y limpiar
    saveDataToLocalStorage();
    document.getElementById('entryForm').reset();
    
    // Actualizar tablas
    populateInventoryTable();
    populateProductSelects();
    
    showAlert('Éxito', `Se han registrado ${quantity} ${product.unit} del producto "${product.name}"`);
}

/**
 * Registra una salida de productos (venta o pérdida)
 * Disminuye el stock del producto y registra el movimiento
 * 
 * @param {Event} e - Evento del formulario
 */
function handleProductExit(e) {
    e.preventDefault();
    
    // Obtener valores
    const productId = parseInt(document.getElementById('exitProduct').value);
    const quantity = parseInt(document.getElementById('exitQuantity').value);
    const exitType = document.getElementById('exitType').value;
    const notes = document.getElementById('exitNotes').value.trim();
    
    // Validar
    if (!productId || !quantity || quantity <= 0) {
        alert('Por favor completa los campos correctamente');
        return;
    }
    
    // Encontrar producto
    const product = appState.products.find(p => p.id === productId);
    if (!product) {
        alert('Producto no encontrado');
        return;
    }
    
    // Validar que hay suficiente stock
    if (product.quantity < quantity) {
        alert(`No hay suficiente stock. Disponible: ${product.quantity} ${product.unit}`);
        return;
    }
    
    // Registrar movimiento
    addMovement({
        type: 'salida',
        productId: productId,
        productName: product.name,
        quantity: quantity,
        details: `${exitType}: ${notes || 'Sin notas'}`
    });
    
    // Disminuir stock
    product.quantity -= quantity;
    
    // Guardar y limpiar
    saveDataToLocalStorage();
    document.getElementById('exitForm').reset();
    
    // Actualizar tablas
    populateInventoryTable();
    populateProductSelects();
    
    showAlert('Éxito', `Se han registrado ${quantity} ${product.unit} de salida del producto "${product.name}"`);
}

// ============================================
// FUNCIONES DE GESTIÓN DE EMPLEADOS (Admin)
// ============================================

/**
 * Maneja el guardado de un empleado (crear o editar)
 * Valida los datos y guarda en el estado y localStorage
 * 
 * @param {Event} e - Evento del formulario
 */
function handleSaveEmployee(e) {
    e.preventDefault();
    
    // Obtener valores del formulario
    const employeeId = document.getElementById('employeeId').value;
    const name = document.getElementById('employeeName').value.trim();
    const username = document.getElementById('employeeUsername').value.trim();
    const status = document.getElementById('employeeStatus').value;
    const notes = document.getElementById('employeeNotes').value.trim();
    
    // Validaciones
    if (!name || !username) {
        showAlert('Error', 'Por favor completa todos los campos requeridos');
        return;
    }
    
    // Validar username único (excepto si estamos editando el mismo)
    const existingEmployee = appState.employees.find(emp => 
        emp.username === username && (!employeeId || emp.id != employeeId)
    );
    
    if (existingEmployee) {
        showAlert('Error', 'El nombre de usuario ya está registrado. Usa uno diferente');
        return;
    }
    
    // Si es edición
    if (employeeId) {
        const employeeIndex = appState.employees.findIndex(emp => emp.id == employeeId);
        if (employeeIndex !== -1) {
            appState.employees[employeeIndex] = {
                id: parseInt(employeeId),
                name,
                username,
                status,
                notes,
                createdAt: appState.employees[employeeIndex].createdAt,
                modifiedAt: new Date().toISOString()
            };
            
            showAlert('Éxito', 'Empleado actualizado correctamente');
            cancelEmployeeEdit();
        }
    } else {
        // Crear nuevo empleado
        const newEmployeeId = getNextEmployeeId();
        
        const newEmployee = {
            id: newEmployeeId,
            name,
            username,
            status,
            notes,
            createdAt: new Date().toISOString(),
            modifiedAt: null
        };
        
        appState.employees.push(newEmployee);
        
        showAlert('Éxito', `Empleado "${name}" creado correctamente`);
    }
    
    // Guardar en localStorage
    saveDataToLocalStorage();
    
    // Limpiar formulario y actualizar tabla
    document.getElementById('employeeForm').reset();
    populateEmployeesTable();
}

/**
 * Carga un empleado en el formulario para editarlo
 * 
 * @param {number} employeeId - ID del empleado a editar
 */
function editEmployee(employeeId) {
    const employee = appState.employees.find(emp => emp.id === employeeId);
    
    if (!employee) return;
    
    // Marcar como editando
    appState.editingEmployeeId = employeeId;
    
    // Llenar formulario
    document.getElementById('employeeId').value = employee.id;
    document.getElementById('employeeName').value = employee.name;
    document.getElementById('employeeUsername').value = employee.username;
    document.getElementById('employeeStatus').value = employee.status;
    document.getElementById('employeeNotes').value = employee.notes;
    
    // Actualizar títulos y botones
    document.getElementById('employeeFormTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Empleado';
    document.getElementById('employeeSubmitBtnText').textContent = 'Actualizar Empleado';
    document.getElementById('employeeResetBtn').style.display = 'inline-block';
    
    // Scroll al formulario
    document.getElementById('employeeForm').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Cancela la edición de un empleado
 */
function cancelEmployeeEdit() {
    appState.editingEmployeeId = null;
    document.getElementById('employeeForm').reset();
    document.getElementById('employeeId').value = '';
    document.getElementById('employeeFormTitle').innerHTML = '<i class="fas fa-user-plus"></i> Crear Nuevo Empleado';
    document.getElementById('employeeSubmitBtnText').textContent = 'Crear Empleado';
    document.getElementById('employeeResetBtn').style.display = 'none';
}

/**
 * Elimina un empleado del sistema
 * 
 * @param {number} employeeId - ID del empleado a eliminar
 */
function deleteEmployee(employeeId) {
    const employee = appState.employees.find(emp => emp.id === employeeId);
    
    if (!employee) return;
    
    // Mostrar confirmación
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    document.getElementById('alertTitle').textContent = 'Confirmar Eliminación';
    document.getElementById('alertMessage').innerHTML = 
        `¿Estás seguro de que deseas eliminar el empleado "${employee.name}"? Esta acción no se puede deshacer.`;
    
    document.getElementById('alertConfirm').onclick = function() {
        // Encontrar y eliminar
        const index = appState.employees.findIndex(emp => emp.id === employeeId);
        
        if (index !== -1) {
            appState.employees.splice(index, 1);
            
            // Guardar y actualizar UI
            saveDataToLocalStorage();
            populateEmployeesTable();
            
            showAlert('Éxito', 'Empleado eliminado correctamente');
            modal.hide();
        }
    };
    
    modal.show();
}

/**
 * Llena la tabla de empleados
 */
function populateEmployeesTable() {
    const tableBody = document.getElementById('employeesTableBody');
    tableBody.innerHTML = '';
    
    if (appState.employees.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay empleados registrados</td></tr>';
        return;
    }
    
    appState.employees.forEach(employee => {
        const row = tableBody.insertRow();
        
        // Formatear fecha
        const date = new Date(employee.createdAt);
        const formattedDate = date.toLocaleDateString('es-ES');
        
        // Badge de estado
        let statusBadge = employee.status === 'activo' 
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>';
        
        row.innerHTML = `
            <td>${employee.id}</td>
            <td>${employee.name}</td>
            <td><code>${employee.username}</code></td>
            <td>${statusBadge}</td>
            <td>${formattedDate}</td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-warning btn-sm" onclick="editEmployee(${employee.id})">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteEmployee(${employee.id})">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </td>
        `;
    });
}

/**
 * Obtiene el siguiente ID disponible para un empleado
 * 
 * @returns {number} Siguiente ID disponible
 */
function getNextEmployeeId() {
    if (appState.employees.length === 0) return 1;
    const maxId = Math.max(...appState.employees.map(e => e.id));
    return maxId + 1;
}

// ============================================
// FUNCIONES DE GESTIÓN DE CATEGORÍAS (Admin)
// ============================================

/**
 * Maneja el guardado de una categoría (crear o editar)
 * Valida los datos y guarda en el estado y localStorage
 * 
 * @param {Event} e - Evento del formulario
 */
function handleSaveCategory(e) {
    e.preventDefault();
    
    // Obtener valores del formulario
    const categoryId = document.getElementById('categoryId').value;
    const name = document.getElementById('categoryName').value.trim().toLowerCase();
    const description = document.getElementById('categoryDescription').value.trim();
    const color = document.getElementById('categoryColor').value;
    
    // Validaciones
    if (!name) {
        showAlert('Error', 'Por favor completa todos los campos requeridos');
        return;
    }
    
    // Validar nombre único (excepto si estamos editando el mismo)
    const existingCategory = appState.categories.find(cat => 
        cat.name === name && (!categoryId || cat.id != categoryId)
    );
    
    if (existingCategory) {
        showAlert('Error', 'Una categoría con ese nombre ya existe');
        return;
    }
    
    // Si es edición
    if (categoryId) {
        const categoryIndex = appState.categories.findIndex(cat => cat.id == categoryId);
        if (categoryIndex !== -1) {
            const oldName = appState.categories[categoryIndex].name;
            
            appState.categories[categoryIndex] = {
                id: parseInt(categoryId),
                name,
                description,
                color
            };
            
            // Actualizar referencias en productos
            appState.products.forEach(product => {
                if (product.category === oldName) {
                    product.category = name;
                }
            });
            
            showAlert('Éxito', 'Categoría actualizada correctamente');
            cancelCategoryEdit();
        }
    } else {
        // Crear nueva categoría
        const newCategoryId = getNextCategoryId();
        
        const newCategory = {
            id: newCategoryId,
            name,
            description,
            color
        };
        
        appState.categories.push(newCategory);
        
        showAlert('Éxito', `Categoría "${name}" creada correctamente`);
    }
    
    // Guardar en localStorage
    saveDataToLocalStorage();
    
    // Limpiar formulario y actualizar
    document.getElementById('categoryForm').reset();
    populateCategoriesTable();
    populateCategorySelects();
    populateProductsTable();
}

/**
 * Carga una categoría en el formulario para editarla
 * 
 * @param {number} categoryId - ID de la categoría a editar
 */
function editCategory(categoryId) {
    const category = appState.categories.find(cat => cat.id === categoryId);
    
    if (!category) return;
    
    // Marcar como editando
    appState.editingCategoryId = categoryId;
    
    // Llenar formulario
    document.getElementById('categoryId').value = category.id;
    document.getElementById('categoryName').value = category.name;
    document.getElementById('categoryDescription').value = category.description;
    document.getElementById('categoryColor').value = category.color;
    
    // Actualizar títulos y botones
    document.getElementById('categoryFormTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Categoría';
    document.getElementById('categorySubmitBtnText').textContent = 'Actualizar Categoría';
    document.getElementById('categoryResetBtn').style.display = 'inline-block';
    
    // Scroll al formulario
    document.getElementById('categoryForm').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Cancela la edición de una categoría
 */
function cancelCategoryEdit() {
    appState.editingCategoryId = null;
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryFormTitle').innerHTML = '<i class="fas fa-tag"></i> Crear Nueva Categoría';
    document.getElementById('categorySubmitBtnText').textContent = 'Crear Categoría';
    document.getElementById('categoryResetBtn').style.display = 'none';
}

/**
 * Elimina una categoría del sistema
 * 
 * @param {number} categoryId - ID de la categoría a eliminar
 */
function deleteCategory(categoryId) {
    const category = appState.categories.find(cat => cat.id === categoryId);
    
    if (!category) return;
    
    // Validar que no haya productos usando esta categoría
    const productsUsingCategory = appState.products.filter(p => p.category === category.name);
    
    if (productsUsingCategory.length > 0) {
        showAlert('Error', `No puedes eliminar esta categoría porque hay ${productsUsingCategory.length} productos usando esta categoría. Primero reasigna los productos a otra categoría`);
        return;
    }
    
    // Mostrar confirmación
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    document.getElementById('alertTitle').textContent = 'Confirmar Eliminación';
    document.getElementById('alertMessage').innerHTML = 
        `¿Estás seguro de que deseas eliminar la categoría "${category.name}"? Esta acción no se puede deshacer.`;
    
    document.getElementById('alertConfirm').onclick = function() {
        // Encontrar y eliminar
        const index = appState.categories.findIndex(cat => cat.id === categoryId);
        
        if (index !== -1) {
            appState.categories.splice(index, 1);
            
            // Guardar y actualizar UI
            saveDataToLocalStorage();
            populateCategoriesTable();
            populateCategorySelects();
            
            showAlert('Éxito', 'Categoría eliminada correctamente');
            modal.hide();
        }
    };
    
    modal.show();
}

/**
 * Llena la tabla de categorías
 */
function populateCategoriesTable() {
    const tableBody = document.getElementById('categoriesTableBody');
    tableBody.innerHTML = '';
    
    if (appState.categories.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay categorías registradas</td></tr>';
        return;
    }
    
    appState.categories.forEach(category => {
        const row = tableBody.insertRow();
        
        // Contar productos en esta categoría
        const productCount = appState.products.filter(p => p.category === category.name).length;
        
        row.innerHTML = `
            <td>${category.id}</td>
            <td>${category.name}</td>
            <td>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <div style="width: 30px; height: 30px; background-color: ${category.color}; border-radius: 5px; border: 1px solid #ccc;"></div>
                    <code>${category.color}</code>
                </div>
            </td>
            <td>${category.description || '-'}</td>
            <td><span class="badge bg-info">${productCount} productos</span></td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-warning btn-sm" onclick="editCategory(${category.id})">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteCategory(${category.id})">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </td>
        `;
    });
}

/**
 * Actualiza los select de categorías con las categorías actuales
 */
function populateCategorySelects() {
    const select = document.getElementById('productCategory');
    const currentValue = select.value;
    
    select.innerHTML = '<option value="">-- Selecciona una categoría --</option>';
    
    appState.categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.name;
        option.textContent = category.name;
        select.appendChild(option);
    });
    
    select.value = currentValue;
}

/**
 * Obtiene el siguiente ID disponible para una categoría
 * 
 * @returns {number} Siguiente ID disponible
 */
function getNextCategoryId() {
    if (appState.categories.length === 0) return 1;
    const maxId = Math.max(...appState.categories.map(c => c.id));
    return maxId + 1;
}


function addMovement(movement) {
    const completeMovement = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        user: appState.currentUser,
        type: movement.type,
        productId: movement.productId,
        productName: movement.productName,
        quantity: movement.quantity,
        details: movement.details
    };
    
    appState.movements.push(completeMovement);
    saveDataToLocalStorage();
}

/**
 * Filtra el historial de movimientos según el tipo seleccionado
 */
function filterHistory() {
    const filterValue = document.getElementById('historyFilter').value;
    const tableBody = document.getElementById('historyTableBody');
    
    let filteredMovements = appState.movements;
    
    // Filtrar si hay un tipo seleccionado
    if (filterValue) {
        filteredMovements = appState.movements.filter(m => m.type === filterValue);
    }
    
    // Ordenar por fecha descendente (más recientes primero)
    filteredMovements.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Llenar tabla
    tableBody.innerHTML = '';
    
    if (filteredMovements.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay movimientos registrados</td></tr>';
        return;
    }
    
    filteredMovements.forEach(movement => {
        const row = tableBody.insertRow();
        
        // Formatear fecha
        const date = new Date(movement.timestamp);
        const formattedDate = date.toLocaleString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        // Determinar tipo de movimiento con ícono
        let typeDisplay = movement.type;
        let typeColor = 'secondary';
        
        switch(movement.type) {
            case 'entrada':
                typeDisplay = '<span class="badge bg-success">Entrada</span>';
                break;
            case 'salida':
                typeDisplay = '<span class="badge bg-danger">Salida</span>';
                break;
            case 'creación':
                typeDisplay = '<span class="badge bg-info">Creación</span>';
                break;
            case 'edición':
                typeDisplay = '<span class="badge bg-warning">Edición</span>';
                break;
            case 'eliminación':
                typeDisplay = '<span class="badge bg-dark">Eliminación</span>';
                break;
        }
        
        row.innerHTML = `
            <td>${formattedDate}</td>
            <td>${typeDisplay}</td>
            <td>${movement.productName}</td>
            <td>${movement.quantity > 0 ? movement.quantity : '-'}</td>
            <td>${movement.user}</td>
            <td><small>${movement.details}</small></td>
        `;
    });
}

/**
 * Exporta el historial de movimientos como archivo CSV
 */
function exportHistoryAsCSV() {
    if (appState.movements.length === 0) {
        alert('No hay movimientos para exportar');
        return;
    }
    
    // Preparar encabezados
    const headers = ['Fecha y Hora', 'Tipo', 'Producto', 'Cantidad', 'Usuario', 'Detalles'];
    
    // Preparar datos
    const rows = appState.movements
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .map(movement => {
            const date = new Date(movement.timestamp).toLocaleString('es-ES');
            return [
                date,
                movement.type,
                movement.productName,
                movement.quantity,
                movement.user,
                movement.details
            ];
        });
    
    // Crear contenido CSV
    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
    });
    
    // Descargar archivo
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `historial-inventario-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    showAlert('Éxito', 'Historial exportado correctamente');
}

// ============================================
// FUNCIONES DE VISUALIZACIÓN DE INVENTARIO
// ============================================

/**
 * Llena la tabla de inventario con los productos actuales
 * Muestra cantidad, estado de stock, etc.
 */
function populateInventoryTable() {
    const tableBody = document.getElementById('inventoryTableBody');
    tableBody.innerHTML = '';
    
    if (appState.products.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No hay productos registrados</td></tr>';
        updateInventorySummary();
        return;
    }
    
    appState.products.forEach(product => {
        const row = tableBody.insertRow();
        
        // Determinar estado del stock
        let stockStatus = '';
        let statusClass = '';
        
        if (product.quantity === 0) {
            stockStatus = '❌ Agotado';
            statusClass = 'stock-low';
        } else if (product.quantity < product.minStock) {
            stockStatus = '⚠️ Bajo';
            statusClass = 'stock-warning';
        } else {
            stockStatus = '✓ OK';
            statusClass = 'stock-ok';
        }
        
        row.innerHTML = `
            <td>${product.id}</td>
            <td>${product.name}</td>
            <td><span class="badge bg-light text-dark">${product.category}</span></td>
            <td>${product.quantity}</td>
            <td>${product.unit}</td>
            <td>${product.minStock}</td>
            <td><span class="${statusClass}">${stockStatus}</span></td>
        `;
    });
    
    // Actualizar resumen
    updateInventorySummary();
}

/**
 * Actualiza el resumen del inventario con tarjetas de estado
 */
function updateInventorySummary() {
    const summary = document.getElementById('inventorySummary');
    
    if (appState.products.length === 0) {
        summary.innerHTML = '';
        return;
    }
    
    // Contar productos por estado
    const lowStockCount = appState.products.filter(p => p.quantity < p.minStock).length;
    const agotadosCount = appState.products.filter(p => p.quantity === 0).length;
    const totalProducts = appState.products.length;
    const totalValue = appState.products.reduce((sum, p) => sum + (p.quantity * p.price), 0);
    
    summary.innerHTML = `
        <div class="col-md-3 mb-2">
            <div class="card border-danger">
                <div class="card-body text-center">
                    <h6>Productos Agotados</h6>
                    <h3 class="text-danger">${agotadosCount}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-2">
            <div class="card border-warning">
                <div class="card-body text-center">
                    <h6>Stock Bajo</h6>
                    <h3 class="text-warning">${lowStockCount}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-2">
            <div class="card border-info">
                <div class="card-body text-center">
                    <h6>Total Productos</h6>
                    <h3 class="text-info">${totalProducts}</h3>
                </div>
            </div>
        </div>
        <div class="col-md-3 mb-2">
            <div class="card border-success">
                <div class="card-body text-center">
                    <h6>Valor Total</h6>
                    <h3 class="text-success">$${totalValue.toFixed(2)}</h3>
                </div>
            </div>
        </div>
    `;
}

/**
 * Filtra la tabla de inventario según el texto de búsqueda
 */
function filterInventory() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const tableBody = document.getElementById('inventoryTableBody');
    const rows = tableBody.querySelectorAll('tr');
    
    // Si hay un mensaje de "sin productos", no filtrar
    if (rows.length === 1 && rows[0].textContent.includes('No hay productos')) {
        return;
    }
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    });
}

/**
 * Llena la tabla de productos del panel de administración
 */
function populateProductsTable() {
    const tableBody = document.getElementById('productsTableBody');
    tableBody.innerHTML = '';
    
    if (appState.products.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No hay productos registrados</td></tr>';
        return;
    }
    
    appState.products.forEach(product => {
        const row = tableBody.insertRow();
        
        row.innerHTML = `
            <td>${product.id}</td>
            <td>${product.name}</td>
            <td><span class="badge bg-light text-dark">${product.category}</span></td>
            <td>${product.quantity}</td>
            <td>${product.unit}</td>
            <td>${product.minStock}</td>
            <td>$${product.price.toFixed(2)}</td>
            <td>
                <div class="btn-group" role="group">
                    <button class="btn btn-warning btn-sm" onclick="editProduct(${product.id})">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </td>
        `;
    });
}

/**
 * Llena los select de productos para los formularios de movimientos
 */
function populateProductSelects() {
    const entrySelect = document.getElementById('entryProduct');
    const exitSelect = document.getElementById('exitProduct');
    
    // Guardar la opción por defecto
    const defaultOption = '<option value="">-- Selecciona un producto --</option>';
    
    // Limpiar y rellenar
    entrySelect.innerHTML = defaultOption;
    exitSelect.innerHTML = defaultOption;
    
    appState.products.forEach(product => {
        const option = document.createElement('option');
        option.value = product.id;
        option.textContent = `${product.name} (${product.quantity} ${product.unit})`;
        entrySelect.appendChild(option);
        
        // Para salida, agregar disponibilidad
        const option2 = document.createElement('option');
        option2.value = product.id;
        option2.textContent = `${product.name} (Disponible: ${product.quantity} ${product.unit})`;
        exitSelect.appendChild(option2);
    });
    
    // Actualizar categorías disponibles
    populateCategorySelects();
}

// ============================================
// FUNCIONES DE ESTADÍSTICAS (Admin)
// ============================================

/**
 * Actualiza todas las estadísticas mostradas en el panel de análisis
 */
function updateStatistics() {
    if (appState.userRole !== 'admin') return;
    
    // Productos con bajo stock
    const lowStockProducts = appState.products.filter(p => p.quantity < p.minStock);
    document.getElementById('lowStockCount').textContent = lowStockProducts.length;
    
    // Total de productos
    document.getElementById('totalProductsCount').textContent = appState.products.length;
    
    // Total de movimientos
    document.getElementById('totalMovementsCount').textContent = appState.movements.length;
    
    // Valor total del inventario
    const totalValue = appState.products.reduce((sum, p) => sum + (p.quantity * p.price), 0);
    document.getElementById('totalInventoryValue').textContent = `$${totalValue.toFixed(2)}`;
    
    // Llenar tabla de bajo stock
    populateLowStockTable(lowStockProducts);
    
    // Llenar tabla de top movimientos
    populateTopMovementsChart();
}

/**
 * Llena la tabla de productos con bajo stock
 * 
 * @param {Array} lowStockProducts - Array de productos con bajo stock
 */
function populateLowStockTable(lowStockProducts) {
    const tableBody = document.getElementById('lowStockTableBody');
    tableBody.innerHTML = '';
    
    if (lowStockProducts.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" class="text-center text-success">Todos los productos tienen stock adecuado ✓</td></tr>';
        return;
    }
    
    lowStockProducts.forEach(product => {
        const difference = product.minStock - product.quantity;
        const row = tableBody.insertRow();
        
        row.innerHTML = `
            <td>${product.name}</td>
            <td><strong>${product.quantity}</strong></td>
            <td>${product.minStock}</td>
            <td><span class="badge bg-danger">${difference} para alcanzar mínimo</span></td>
        `;
    });
}

/**
 * Muestra los productos más movidos en barras de progreso
 */
function populateTopMovementsChart() {
    const container = document.getElementById('topMovementsContainer');
    container.innerHTML = '';
    
    // Contar movimientos por producto
    const movementsByProduct = {};
    
    appState.movements.forEach(movement => {
        if (movement.productId) {
            if (!movementsByProduct[movement.productId]) {
                movementsByProduct[movement.productId] = {
                    name: movement.productName,
                    count: 0
                };
            }
            movementsByProduct[movement.productId].count++;
        }
    });
    
    // Convertir a array y ordenar
    const topMovements = Object.values(movementsByProduct)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    
    if (topMovements.length === 0) {
        container.innerHTML = '<p class="text-muted">Sin movimientos registrados</p>';
        return;
    }
    
    // Encontrar el máximo para escalar
    const maxCount = topMovements[0].count;
    
    topMovements.forEach((item, index) => {
        const percentage = (item.count / maxCount) * 100;
        
        const html = `
            <div class="mb-3">
                <div class="d-flex justify-content-between mb-1">
                    <small>${index + 1}. ${item.name}</small>
                    <small><strong class="badge bg-primary">${item.count} movimientos</strong></small>
                </div>
                <div class="progress" style="height: 20px;">
                    <div class="progress-bar" role="progressbar" 
                         style="width: ${percentage}%;" 
                         aria-valuenow="${item.count}" 
                         aria-valuemin="0" 
                         aria-valuemax="${maxCount}">
                    </div>
                </div>
            </div>
        `;
        
        container.innerHTML += html;
    });
}

// ============================================
// FUNCIONES DE PERSISTENCIA (LocalStorage)
// ============================================

/**
 * Carga todos los datos del localStorage
 * Se ejecuta al iniciar la aplicación
 */
function loadDataFromLocalStorage() {
    // Cargar productos
    const storedProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (storedProducts) {
        try {
            appState.products = JSON.parse(storedProducts);
        } catch (e) {
            console.error('Error al cargar productos:', e);
            appState.products = [];
        }
    }
    
    // Cargar movimientos/historial
    const storedMovements = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
    if (storedMovements) {
        try {
            appState.movements = JSON.parse(storedMovements);
        } catch (e) {
            console.error('Error al cargar movimientos:', e);
            appState.movements = [];
        }
    }
    
    // Cargar empleados
    const storedEmployees = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
    if (storedEmployees) {
        try {
            appState.employees = JSON.parse(storedEmployees);
        } catch (e) {
            console.error('Error al cargar empleados:', e);
            appState.employees = [];
        }
    }
    
    // Cargar categorías
    const storedCategories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (storedCategories) {
        try {
            appState.categories = JSON.parse(storedCategories);
        } catch (e) {
            console.error('Error al cargar categorías:', e);
            // Mantener las categorías por defecto si hay error
        }
    }
}

/**
 * Guarda todos los datos en localStorage
 * Se llama después de cualquier cambio importante
 */
function saveDataToLocalStorage() {
    try {
        // Guardar productos
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(appState.products));
        
        // Guardar movimientos
        localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(appState.movements));
        
        // Guardar empleados
        localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(appState.employees));
        
        // Guardar categorías
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(appState.categories));
    } catch (e) {
        console.error('Error al guardar datos:', e);
        alert('Error al guardar los datos. Verifica el espacio disponible.');
    }
}

/**
 * Obtiene el siguiente ID disponible para un producto
 * 
 * @returns {number} Siguiente ID disponible
 */
function getNextProductId() {
    if (appState.products.length === 0) return 1;
    const maxId = Math.max(...appState.products.map(p => p.id));
    return maxId + 1;
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

/**
 * Muestra una alerta modal personalizada
 * 
 * @param {string} title - Título de la alerta
 * @param {string} message - Mensaje de la alerta
 */
function showAlert(title, message) {
    const modal = new bootstrap.Modal(document.getElementById('alertModal'));
    document.getElementById('alertTitle').textContent = title;
    document.getElementById('alertMessage').innerHTML = message;
    
    // Remover el onclick anterior
    document.getElementById('alertConfirm').onclick = null;
    
    // Solo cerrar cuando se haga clic en confirmar
    document.getElementById('alertConfirm').onclick = function() {
        modal.hide();
    };
    
    modal.show();
}

/**
 * Valida un número para ser positivo
 * 
 * @param {number} value - Valor a validar
 * @returns {boolean} True si es válido
 */
function isValidNumber(value) {
    return !isNaN(value) && value >= 0;
}

/**
 * Formatea una fecha al formato local
 * 
 * @param {string} dateString - Fecha como string ISO
 * @returns {string} Fecha formateada
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ============================================
// INICIALIZACIÓN DE DATOS DE EJEMPLO (Opcional)
// ============================================

/**
 * Función para agregar datos de demostración
 * Descomenta esta línea para tener productos de ejemplo
 * 
 * Útil para pruebas: initializeDemoData();
 */
function initializeDemoData() {
    // Solo si no hay productos
    if (appState.products.length === 0) {
        const demoProducts = [
            {
                id: 1,
                name: 'Leche Entera',
                category: 'lácteos',
                quantity: 50,
                unit: 'litros',
                minStock: 10,
                price: 3.50,
                description: 'Leche pasteurizada 100% pura',
                createdAt: new Date().toISOString()
            },
            {
                id: 2,
                name: 'Pechuga de Pollo',
                category: 'proteínas',
                quantity: 30,
                unit: 'kg',
                minStock: 5,
                price: 8.50,
                description: 'Pechuga de pollo fresca',
                createdAt: new Date().toISOString()
            },
            {
                id: 3,
                name: 'Harina de Trigo',
                category: 'harinas',
                quantity: 100,
                unit: 'kg',
                minStock: 20,
                price: 1.50,
                description: 'Harina integral de trigo',
                createdAt: new Date().toISOString()
            },
            {
                id: 4,
                name: 'Tomate',
                category: 'verduras',
                quantity: 2,
                unit: 'kg',
                minStock: 10,
                price: 2.00,
                description: 'Tomates frescos',
                createdAt: new Date().toISOString()
            },
            {
                id: 5,
                name: 'Manzana',
                category: 'frutas',
                quantity: 40,
                unit: 'kg',
                minStock: 15,
                price: 3.50,
                description: 'Manzanas rojas importadas',
                createdAt: new Date().toISOString()
            }
        ];
        
        appState.products = demoProducts;
        saveDataToLocalStorage();
    }
}

// Comentar o descomentar la siguiente línea para agregar datos de ejemplo
// initializeDemoData();
