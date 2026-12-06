# Base de Datos — `restaurante_ventas_v2`

Scripts SQL organizados para versionar en GitHub y levantar la base de datos en orden.

## Orden de ejecución

1. **`01_schema_tablas.sql`**: Crea la base de datos `restaurante_ventas_v2`, las 22 tablas, claves foráneas, índices y restricciones (`CHECK`).
2. **`02_triggers.sql`**: Crea los triggers de integridad de datos, actualización de totales de venta, gestión de estado de mesas y registro de incidentes.
3. **`03_procedimientos.sql`**: Crea los procedimientos almacenados `sp_cerrar_caja` y `sp_emitir_comprobante`.
4. **`04_vistas.sql`**: Crea las vistas operativas y de reportes (`v_incidentes_abiertos`, `v_mesas_libres`, `v_pedidos_cocina`, `v_pedidos_listos`, `v_resumen_caja`, `v_ventas_diarias`).
5. **`05_datos_prueba.sql`**: Carga los datos iniciales de prueba para desarrollo (catálogos, productos, combos, mesas, métodos de pago, series, empleados, clientes, repartidores, usuarios, cajas, reservas, carrito, ventas, pagos, comprobantes, deliveries, incidentes y bitácora).

## Ejecución rápida (CLI)

```bash
mysql -u root -p < database/01_schema_tablas.sql
mysql -u root -p < database/02_triggers.sql
mysql -u root -p < database/03_procedimientos.sql
mysql -u root -p < database/04_vistas.sql
mysql -u root -p < database/05_datos_prueba.sql