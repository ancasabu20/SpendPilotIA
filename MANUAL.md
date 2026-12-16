# Manual de Usuario — SpendPilot AI

## ¿Para qué sirve?
SpendPilot AI es tu copiloto financiero personal. Te permite registrar **gastos, ingresos y recibos** escribiendo un mensaje normal por **WhatsApp**, recibir **recordatorios automáticos** antes de que venza un pago y consultar todo organizado en tu **portal web**.

---

## 1. Cómo usar SpendPilot AI desde WhatsApp (flujo principal)

No necesitas llenar formularios en cada compra. Solo abre el chat de WhatsApp con el número configurado de SpendPilot AI y escribe en lenguaje natural:

### Registrar un gasto
Escribe el monto y en qué gastaste. Por ejemplo:
- *"Gasté 38.000 en almuerzo"*
- *"Pagué 15.000 de transporte en Uber"*

La inteligencia artificial identifica automáticamente el monto, la categoría y la descripción, guarda el gasto y te responde confirmando el registro.

### Registrar un ingreso
Escribe cuánto recibiste y de dónde viene. Por ejemplo:
- *"Recibí 850.000 de pago de cliente"*
- *"Me pagaron 1.200.000 de nómina"*

### Registrar un recibo o tarjeta próxima a vencer
Escribe el nombre del servicio, el monto y el día de pago. Por ejemplo:
- *"Recibo de luz 120.000 vence el día 20"*
- *"Tarjeta de crédito 450.000 vence el 15"*

### Recibir alertas automáticas
Cada día el sistema revisa tus recibos pendientes y te envía un recordatorio por WhatsApp antes de la fecha límite para que no pagues recargos por olvido.

> **Nota:** En esta versión solo se procesan **mensajes de texto** (las notas de voz y fotos de facturas llegarán en una próxima actualización).

---

## 2. Cómo entrar y usar el portal web

El portal web te permite ver tus números claros, buscar movimientos pasados, pagar recibos y también registrar movimientos manualmente si estás frente al computador.

1. Abre tu navegador (Chrome, Safari, Edge o Firefox).
2. Entra a **http://localhost:5173**.
3. Verás 4 secciones principales:
   - **Resumen:** Ingresos, Gastos y Balance de la vista actual.
   - **Registrar movimiento:** formulario rápido para registrar desde el navegador.
   - **Últimos movimientos:** historial con buscador, filtro por tipo y páginas.
   - **Recibos pendientes:** lista de facturas próximas a vencer.

![Pantalla principal de SpendPilot AI](docs/screenshots/01-dashboard.png)

### Buscar, filtrar y compartir una vista
1. Escribe una palabra en **Buscar movimiento** para filtrar por descripción o categoría.
2. Usa **Filtrar por tipo** para ver *Todos*, *Gastos* o *Ingresos*.
3. Usa **Anterior** y **Siguiente** para cambiar de página.
4. La dirección del navegador (URL) guarda tus filtros automáticamente: puedes copiarla para compartirla o usar el botón **Atrás** del navegador.

![Filtros y paginación](docs/screenshots/03-filtros-url.png)

### Registrar un movimiento manualmente (alternativa en web)
1. En **Registrar movimiento**, elige **Gasto** o **Ingreso**.
2. Escribe el **Monto (COP)**, la **Categoría** y la **Descripción**.
3. Presiona **Guardar** (o la tecla `Enter`).

![Registrar movimiento](docs/screenshots/02-registrar-movimiento.png)

### Pagar un recibo pendiente
1. Ubica el recibo en **Recibos pendientes**.
2. Haz clic en **Pagar** para marcarlo como pagado y quitarlo de la lista.

### Usar el portal solo con teclado
- **`Tab`:** avanza entre campos, filtros y botones (un borde verde indica dónde estás).
- **`Flechas`:** cambian opciones en las listas desplegables.
- **`Enter` o `Espacio`:** activan botones y casillas.

---

## 3. Problemas comunes y qué hacer

| Situación o mensaje | Qué significa | Qué hacer |
| :--- | :--- | :--- |
| **Envié un mensaje por WhatsApp y no se registró** | El mensaje no incluía un monto claro o fue una nota de voz/imagen. | Envía un mensaje de texto indicando al menos el monto y el concepto (ej. *"Gasté 25.000 en café"*). |
| **"El monto debe ser mayor a 0"** o **"al menos 3 caracteres"** | En el formulario web faltó llenar un campo o el valor no es válido. | Corrige el campo señalado y vuelve a presionar **Guardar**. |
| **"Se revirtió el cambio porque el servidor falló..."** | El servidor no pudo guardar (o está marcada la casilla *"Simular fallo del servidor"*). | Desmarca la casilla de simulación si está activa y presiona **Guardar** de nuevo. |
| **"No se pudieron cargar los movimientos"** | El portal web no logra conectarse con el servidor. | Haz clic en **Reintentar** o verifica que el servidor esté encendido. |
| **"No hay movimientos para los filtros actuales"** | Ningún registro coincide con tu búsqueda. | Borra el texto del buscador o cambia el filtro a **Todos**. |
