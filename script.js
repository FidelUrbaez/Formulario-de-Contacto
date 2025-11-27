// Variables globales
let currentQRCode = null;

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    // Verificar que la biblioteca QRCode esté cargada
    if (typeof qrcode === 'undefined') {
        console.error('La biblioteca QRCode no se ha cargado correctamente');
        showError('Error: No se pudo cargar la biblioteca para generar códigos QR');
        return;
    }
    initializeForm();
});

// Inicializar el formulario y eventos
function initializeForm() {
    const form = document.getElementById('contactForm');
    const clearButton = document.getElementById('clearForm');
    const downloadButton = document.getElementById('downloadQR');
    const generateAnotherButton = document.getElementById('generateAnother');

    // Evento para envío del formulario
    form.addEventListener('submit', handleFormSubmit);
    
    // Evento para limpiar formulario
    clearButton.addEventListener('click', clearForm);
    
    // Evento para descargar QR
    downloadButton.addEventListener('click', downloadQR);
    
    // Evento para generar otro QR
    generateAnotherButton.addEventListener('click', generateAnother);

    // Validación en tiempo real
    setupRealTimeValidation();
}

// Manejar envío del formulario
async function handleFormSubmit(event) {
    event.preventDefault();
    
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.innerHTML;
    
    try {
        // Mostrar estado de carga
        submitButton.innerHTML = '<i class="icon">...</i> Generando QR...';
        submitButton.disabled = true;
        submitButton.classList.add('loading');

        // Obtener datos del formulario
        const formData = getFormData();
        
        // Validar datos requeridos
        if (!validateRequiredFields(formData)) {
            throw new Error('Por favor complete todos los campos requeridos');
        }

        // Generar vCard
        const vCardData = generateVCard(formData);
        
        // Generar código QR
        generateQRCode(vCardData);
        
        // Mostrar vista previa del contacto
        showContactPreview(formData);
        
        // Mostrar sección del QR
        showQRSection();
        
    } catch (error) {
        console.error('Error al generar QR:', error);
        alert('Error al generar el código QR: ' + error.message);
    } finally {
        // Restaurar botón
        submitButton.innerHTML = originalText;
        submitButton.disabled = false;
        submitButton.classList.remove('loading');
    }
}

// Obtener datos del formulario
function getFormData() {
    return {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        company: document.getElementById('company').value.trim(),
        position: document.getElementById('position').value.trim(),
        website: document.getElementById('website').value.trim(),
        address: document.getElementById('address').value.trim(),
        notes: document.getElementById('notes').value.trim()
    };
}

// Validar campos requeridos
function validateRequiredFields(data) {
    const requiredFields = ['firstName', 'lastName', 'phone'];
    
    for (const field of requiredFields) {
        if (!data[field]) {
            const fieldElement = document.getElementById(field);
            fieldElement.focus();
            fieldElement.style.borderColor = '#f56565';
            setTimeout(() => {
                fieldElement.style.borderColor = '';
            }, 3000);
            return false;
        }
    }
    
    // Validar formato de email si se proporciona
    if (data.email && !isValidEmail(data.email)) {
        const emailElement = document.getElementById('email');
        emailElement.focus();
        emailElement.style.borderColor = '#f56565';
        alert('Por favor ingrese un email válido');
        return false;
    }
    
    return true;
}

// Validar formato de email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Generar vCard (formato estándar para contactos)
function generateVCard(data) {
    let vcard = 'BEGIN:VCARD\n';
    vcard += 'VERSION:3.0\n';
    
    // Nombre completo
    vcard += `FN:${data.firstName} ${data.lastName}\n`;
    vcard += `N:${data.lastName};${data.firstName};;;\n`;
    
    // Teléfono
    if (data.phone) {
        vcard += `TEL;TYPE=CELL:${data.phone}\n`;
    }
    
    // Email
    if (data.email) {
        vcard += `EMAIL:${data.email}\n`;
    }
    
    // Empresa y cargo
    if (data.company) {
        vcard += `ORG:${data.company}\n`;
    }
    if (data.position) {
        vcard += `TITLE:${data.position}\n`;
    }
    
    // Sitio web
    if (data.website) {
        vcard += `URL:${data.website}\n`;
    }
    
    // Dirección
    if (data.address) {
        vcard += `ADR:;;${data.address};;;;\n`;
    }
    
    // Notas
    if (data.notes) {
        vcard += `NOTE:${data.notes}\n`;
    }
    
    vcard += 'END:VCARD';
    
    return vcard;
}

// Generar código QR
function generateQRCode(vCardData) {
    const canvas = document.getElementById('qrcode');
    
    try {
        // Verificar que qrcode esté disponible
        if (typeof qrcode === 'undefined') {
            throw new Error('La biblioteca QRCode no está disponible');
        }
        
        // Crear el QR code usando qrcode-generator
        const qr = qrcode(0, 'M'); // nivel de corrección de error M
        qr.addData(vCardData);
        qr.make();
        
        // Configurar el canvas
        const ctx = canvas.getContext('2d');
        const cellSize = 8;
        const margin = 16;
        const size = qr.getModuleCount() * cellSize + margin * 2;
        
        canvas.width = size;
        canvas.height = size;
        
        // Limpiar el canvas
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        
        // Dibujar el QR code
        ctx.fillStyle = '#000000';
        for (let row = 0; row < qr.getModuleCount(); row++) {
            for (let col = 0; col < qr.getModuleCount(); col++) {
                if (qr.isDark(row, col)) {
                    ctx.fillRect(
                        col * cellSize + margin,
                        row * cellSize + margin,
                        cellSize,
                        cellSize
                    );
                }
            }
        }
        
        currentQRCode = canvas;
        
        console.log('QR Code generado exitosamente');
        console.log('vCard data:', vCardData);
        
    } catch (error) {
        throw new Error('Error al generar el código QR: ' + error.message);
    }
}

// Mostrar vista previa del contacto
function showContactPreview(data) {
    const previewSection = document.getElementById('contactPreview');
    const detailsContainer = document.getElementById('contactDetails');
    
    let html = '';
    
    // Información básica
    if (data.firstName || data.lastName) {
        html += `<div class="contact-item">
            <span class="icon">👤</span>
            <strong>Nombre:</strong> ${data.firstName} ${data.lastName}
        </div>`;
    }
    
    if (data.phone) {
        html += `<div class="contact-item">
            <span class="icon">📞</span>
            <strong>Teléfono:</strong> ${data.phone}
        </div>`;
    }
    
    if (data.email) {
        html += `<div class="contact-item">
            <span class="icon">📧</span>
            <strong>Email:</strong> ${data.email}
        </div>`;
    }
    
    if (data.company) {
        html += `<div class="contact-item">
            <span class="icon">🏢</span>
            <strong>Empresa:</strong> ${data.company}
        </div>`;
    }
    
    if (data.position) {
        html += `<div class="contact-item">
            <span class="icon">💼</span>
            <strong>Cargo:</strong> ${data.position}
        </div>`;
    }
    
    if (data.website) {
        html += `<div class="contact-item">
            <span class="icon">🌐</span>
            <strong>Web:</strong> ${data.website}
        </div>`;
    }
    
    if (data.address) {
        html += `<div class="contact-item">
            <span class="icon">📍</span>
            <strong>Dirección:</strong> ${data.address}
        </div>`;
    }
    
    if (data.notes) {
        html += `<div class="contact-item">
            <span class="icon">📝</span>
            <strong>Notas:</strong> ${data.notes}
        </div>`;
    }
    
    detailsContainer.innerHTML = html;
    previewSection.style.display = 'block';
    
    // Scroll suave hacia la vista previa
    previewSection.scrollIntoView({ behavior: 'smooth' });
}

// Mostrar sección del QR
function showQRSection() {
    const qrSection = document.getElementById('qrSection');
    qrSection.style.display = 'block';
    
    // Scroll suave hacia el QR
    setTimeout(() => {
        qrSection.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

// Descargar código QR
function downloadQR() {
    if (!currentQRCode) {
        alert('No hay código QR para descargar');
        return;
    }
    
    try {
        // Crear enlace de descarga
        const link = document.createElement('a');
        link.download = `contacto-qr-${Date.now()}.png`;
        link.href = currentQRCode.toDataURL();
        
        // Simular click para descargar
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        console.log('QR Code descargado exitosamente');
        
    } catch (error) {
        console.error('Error al descargar QR:', error);
        alert('Error al descargar el código QR');
    }
}

// Generar otro QR
function generateAnother() {
    // Ocultar secciones del QR y vista previa
    document.getElementById('qrSection').style.display = 'none';
    document.getElementById('contactPreview').style.display = 'none';
    
    // Scroll hacia el formulario
    document.getElementById('contactForm').scrollIntoView({ behavior: 'smooth' });
    
    // Enfocar primer campo
    document.getElementById('firstName').focus();
}

// Limpiar formulario
function clearForm() {
    if (confirm('¿Está seguro de que desea limpiar el formulario?')) {
        document.getElementById('contactForm').reset();
        document.getElementById('qrSection').style.display = 'none';
        document.getElementById('contactPreview').style.display = 'none';
        currentQRCode = null;
        
        // Enfocar primer campo
        document.getElementById('firstName').focus();
    }
}

// Configurar validación en tiempo real
function setupRealTimeValidation() {
    const inputs = document.querySelectorAll('input, textarea');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateField(this);
        });
        
        input.addEventListener('input', function() {
            // Limpiar estilos de error mientras el usuario escribe
            if (this.style.borderColor === '#f56565' || this.style.borderColor === 'rgb(245, 101, 101)') {
                this.style.borderColor = '';
            }
        });
    });
}

// Validar campo individual
function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.name;
    
    // Campos requeridos
    if (field.required && !value) {
        field.style.borderColor = '#f56565';
        return false;
    }
    
    // Validaciones específicas
    switch (fieldName) {
        case 'email':
            if (value && !isValidEmail(value)) {
                field.style.borderColor = '#f56565';
                return false;
            }
            break;
            
        case 'phone':
            if (value && !isValidPhone(value)) {
                field.style.borderColor = '#f56565';
                return false;
            }
            break;
            
        case 'website':
            if (value && !isValidURL(value)) {
                field.style.borderColor = '#f56565';
                return false;
            }
            break;
    }
    
    // Campo válido
    if (value) {
        field.style.borderColor = '#48bb78';
    }
    return true;
}

// Validar teléfono (formato básico)
function isValidPhone(phone) {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{7,15}$/;
    return phoneRegex.test(phone);
}

// Validar URL
function isValidURL(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Formatear teléfono mientras se escribe
document.getElementById('phone').addEventListener('input', function(e) {
    let value = e.target.value.replace(/\D/g, ''); // Solo números
    
    // Formatear según longitud
    if (value.length >= 10) {
        if (value.startsWith('1')) {
            // Formato estadounidense: +1 300 123 4567
            value = '+1 ' + value.substring(1, 4) + ' ' + value.substring(4, 7) + ' ' + value.substring(7, 11);
        } else {
            // Formato general: (300) 123-4567
            value = '(' + value.substring(0, 3) + ') ' + value.substring(3, 6) + '-' + value.substring(6, 10);
        }
    }
    
    e.target.value = value;
});

// Efectos de animación para mejorar la UX
function addSuccessAnimation(element) {
    element.style.transform = 'scale(1.05)';
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 200);
}

// Mostrar mensajes de éxito
function showSuccessMessage(message) {
    const successDiv = document.createElement('div');
    successDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #48bb78;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    successDiv.textContent = message;
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(successDiv);
        }, 300);
    }, 3000);
}

// Mostrar mensajes de error
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #e53e3e;
        color: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    errorDiv.textContent = message;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(errorDiv)) {
                document.body.removeChild(errorDiv);
            }
        }, 300);
    }, 5000);
}