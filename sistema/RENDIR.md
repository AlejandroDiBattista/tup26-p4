# Rendir el final

Para rendir el final, debes presentá y defender el sistema del segundo parcial.

Durante la defensa, debes responder preguntas sobre el sistema y hacer pequeños cambios en vivo.

El sistema debe funcionar correctamente y estar listo para que puedas modificarlo durante el examen.


## Ejemplos de preguntas

### Base de datos

- ¿Dónde se definen las tablas de la base de datos?
- ¿En qué parte del código se establece la conexión con la base de datos? ¿Cómo decide la aplicación si usa la base local o la de Turso?
- ¿Cómo se crea una tabla o se agrega un campo? ¿Qué es una migración? ¿Dónde se guardan las migraciones?
- ¿Dónde se cargan los datos de prueba?
- ¿Cómo se guardan los importes? ¿Por qué no se usan números de coma flotante?
- ¿El stock de un producto se guarda o se calcula? ¿Y el saldo de un cliente?
- ¿Qué tablas se modifican cuando se confirma una factura?

### API REST

- ¿Qué ruta de la API REST permite agregar un producto?
- ¿Qué responde la API si se carga un producto con un código que ya existe?
- ¿Dónde se verifica que el usuario haya iniciado sesión antes de procesar una solicitud?
- ¿Qué pasa si un vendedor accede directamente a una ruta reservada para administradores? Mostrá qué responde la API.
- ¿Dónde se genera la respuesta de error de la API?
- ¿Por qué la aplicación cliente no envía el precio ni el total al crear una factura?

### Reglas de negocio

- ¿Dónde se verifica que el stock no quede por debajo de cero?
- ¿Qué pasa si dos vendedores venden la última unidad al mismo tiempo?
- ¿En qué parte del código se garantiza que una factura se guarde completa o no se guarde en absoluto?
- ¿Dónde se asigna el número de factura? ¿Cómo se evitan los saltos en la numeración?
- ¿Qué pasa con las facturas ya emitidas si cambia el precio de un producto? ¿Por qué?
- ¿Dónde se impide vender en cuenta corriente a un consumidor final?
- ¿Dónde se controla el límite de crédito de un cliente?
- ¿Dónde se impide registrar un pago mayor que la deuda?
- ¿Qué hace el sistema cuando se anula una factura?
- ¿Dónde queda registrado cada movimiento de stock?

### Seguridad y permisos

- ¿En qué parte se ingresa el número de la tarjeta de crédito? Pista: revisá qué datos de la tarjeta se guardan.
- ¿Cómo se guardan las contraseñas?
- ¿Dónde se verifica el rol del usuario? ¿Alcanza con ocultar el botón?
- ¿Dónde se configura la clave secreta con la que se firma la sesión? ¿Por qué no está en el repositorio?
- ¿Qué pasa si se desactiva la cuenta de un usuario mientras tiene la sesión abierta?

### Interfaz

- ¿Dónde se define el panel lateral que comparten todas las pantallas?
- ¿Dónde se da formato a los importes y a las fechas?
- ¿Dónde se validan los datos de un formulario? ¿Se usan las mismas reglas en el servidor?
- ¿Cómo se agrega un producto a una venta usando solo el teclado?
- ¿Qué muestra la pantalla mientras se carga un listado, cuando no hay datos o si falla la carga?

### Publicación

- ¿Qué variables de entorno necesita el sistema en producción? ¿Dónde se configuran?
- ¿Cómo se crearon las tablas en Turso?
- ¿Cómo se comprueba que el sitio publicado usa la base de datos de Turso en lugar de una base local?

### Uso de inteligencia artificial

- ¿Qué agente usaste y en qué partes del sistema?
- Mostrá un error que cometió el agente y explicá cómo lo corregiste.

## Ejemplos de cambios en vivo

El cambio puede consistir en modificar una pantalla, ajustar el cálculo de un importe o cambiar una regla de validación.

Por ejemplo:

- agregar el campo «marca» a los productos y mostrarlo en el catálogo
- agregar Mercado Pago como medio de pago para la cuenta corriente
- limitar la venta a 50 unidades de un mismo producto por operación
- exigir, tanto en el formulario como en el servidor, que el teléfono del cliente tenga al menos 8 dígitos
- agregar una columna al listado de facturas
- cambiar a `0002` el punto de venta que figura en la numeración de las facturas
