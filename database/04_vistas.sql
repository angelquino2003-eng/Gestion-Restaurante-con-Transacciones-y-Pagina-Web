-- ============================================================================
-- Proyecto: Sistema de Gestion de Restaurante (Backend Spring Boot + MySQL)
-- Base de datos: restaurante_ventas_v2
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `restaurante_ventas_v2`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `restaurante_ventas_v2`;

SET NAMES utf8mb4;
SET @OLD_TIME_ZONE=@@TIME_ZONE;
SET TIME_ZONE='+00:00';
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO';

-- ============================================================================
-- 04. VISTAS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Vista: `v_incidentes_abiertos`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_incidentes_abiertos`;
CREATE OR REPLACE VIEW `v_incidentes_abiertos` AS 
  select 
  `i`.`id_incidente` AS `id_incidente`,
  `i`.`tipo` AS `tipo`,
  `i`.`fecha_incidente` AS `fecha_incidente`,
  `i`.`monto_perdida` AS `monto_perdida`,
  `i`.`estado` AS `estado`,
  `r`.`nombre` AS `reportado_por`,
  `inv`.`nombre` AS `empleado_involucrado`,
  `i`.`id_venta` AS `id_venta`,
  `i`.`id_caja` AS `id_caja`,
  `i`.`descripcion` AS `descripcion` 
  from ((`incidente` `i` 
  join `empleado` `r` on((`r`.`id_empleado` = `i`.`id_empleado_reporta`))) 
  left join `empleado` `inv` on((`inv`.`id_empleado` = `i`.`id_empleado_involucrado`))) 
  where (`i`.`estado` in ('reportado','en_investigacion'));

-- ----------------------------------------------------------------------------
-- Vista: `v_mesas_libres`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_mesas_libres`;
CREATE OR REPLACE VIEW `v_mesas_libres` AS 
  select 
  `mesa`.`id_mesa` AS `id_mesa`,
  `mesa`.`numero` AS `numero`,
  `mesa`.`capacidad` AS `capacidad` 
  from `mesa` 
  where (`mesa`.`estado` = 'libre');

-- ----------------------------------------------------------------------------
-- Vista: `v_pedidos_cocina`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS v_pedidos_cocina;

CREATE OR REPLACE VIEW v_pedidos_cocina AS
SELECT
    v.id_venta,
    v.tipo_venta,
    m.numero AS mesa,
    v.estado,
    v.fecha_venta AS fecha,
    GROUP_CONCAT(
        CONCAT(
            dv.cantidad,
            ' x ',
            COALESCE(
                p.nombre,
                CONCAT(
                    c.nombre,
                    ' [',
                    (
                        SELECT GROUP_CONCAT(
                            CONCAT(cp.cantidad, ' x ', pp.nombre)
                            ORDER BY pp.nombre ASC
                            SEPARATOR ', '
                        )
                        FROM combo_producto cp
                        JOIN producto pp
                            ON pp.id_producto = cp.id_producto
                        WHERE cp.id_combo = c.id_combo
                    ),
                    ']'
                )
            ),
            IF(
                dv.observaciones IS NULL,
                '',
                CONCAT(' (', dv.observaciones, ')')
            )
        )
        ORDER BY dv.id_detalle ASC
        SEPARATOR ' | '
    ) AS pedido
FROM venta v
JOIN detalle_venta dv
    ON dv.id_venta = v.id_venta
LEFT JOIN producto p
    ON p.id_producto = dv.id_producto
LEFT JOIN combo c
    ON c.id_combo = dv.id_combo
LEFT JOIN mesa m
    ON m.id_mesa = v.id_mesa
LEFT JOIN delivery d
    ON d.id_venta = v.id_venta
WHERE v.estado IN ('pendiente', 'en_proceso')
  AND (d.id_delivery IS NULL OR d.fecha_entrega_programada <= CURDATE())
GROUP BY
    v.id_venta,
    v.tipo_venta,
    m.numero,
    v.estado,
    v.fecha_venta;
-- ----------------------------------------------------------------------------
-- Vista: v_pedidos_listos
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS v_pedidos_listos;

CREATE OR REPLACE VIEW v_pedidos_listos AS
SELECT
    v.id_venta,
    v.tipo_venta,
    m.numero AS mesa,
    e.nombre AS mesero,
    v.hora_listo
FROM venta v
LEFT JOIN mesa m
    ON m.id_mesa = v.id_mesa
LEFT JOIN empleado e
    ON e.id_empleado = v.id_empleado
WHERE v.estado = 'listo';

-- ----------------------------------------------------------------------------
-- Vista: v_resumen_caja
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS v_resumen_caja;

CREATE OR REPLACE VIEW v_resumen_caja AS
SELECT
    c.id_caja,
    e.nombre AS cajero,
    c.estado,
    c.fecha_apertura,
    c.fecha_cierre,
    c.monto_inicial,
    COALESCE(
        (
            SELECT SUM(p.monto)
            FROM pago p
            JOIN metodo_pago mp
                ON mp.id_metodo = p.id_metodo
            WHERE p.id_caja = c.id_caja
              AND p.estado = 'confirmado'
              AND mp.es_efectivo = 1
        ),
        0
    ) AS efectivo_cobrado,
    c.monto_esperado,
    c.monto_final,
    c.diferencia
FROM caja c
JOIN empleado e
    ON e.id_empleado = c.id_empleado;

-- ----------------------------------------------------------------------------
-- Vista: v_ventas_diarias
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS v_ventas_diarias;

CREATE OR REPLACE VIEW v_ventas_diarias AS
SELECT
    CAST(fecha_venta AS DATE) AS dia,
    tipo_venta,
    COUNT(*) AS num_ventas,
    SUM(base_imponible) AS base_imponible,
    SUM(igv) AS igv,
    SUM(total) AS total
FROM venta
WHERE estado = 'finalizada'
GROUP BY
    CAST(fecha_venta AS DATE),
    tipo_venta;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE=@OLD_TIME_ZONE;
