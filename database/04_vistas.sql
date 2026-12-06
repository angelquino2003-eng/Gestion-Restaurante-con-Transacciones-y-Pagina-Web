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
CREATE OR REPLACE VIEW `v_mesas_libres` AS select `mesa`.`id_mesa` AS `id_mesa`,`mesa`.`numero` AS `numero`,`mesa`.`capacidad` AS `capacidad` from `mesa` where (`mesa`.`estado` = 'libre');

-- ----------------------------------------------------------------------------
-- Vista: `v_pedidos_cocina`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_pedidos_cocina`;
CREATE OR REPLACE VIEW `v_pedidos_cocina` AS select `v`.`id_venta` AS `id_venta`,`v`.`tipo_venta` AS `tipo_venta`,`m`.`numero` AS `mesa`,`v`.`estado` AS `estado`,`v`.`fecha_venta` AS `fecha`,group_concat(concat(`dv`.`cantidad`,' x ',coalesce(`p`.`nombre`,concat(`c`.`nombre`,' [',(select group_concat(concat(`cp`.`cantidad`,' x ',`pp`.`nombre`) order by `pp`.`nombre` ASC separator ', ') from (`combo_producto` `cp` join `producto` `pp` on((`pp`.`id_producto` = `cp`.`id_producto`))) where (`cp`.`id_combo` = `c`.`id_combo`)),']')),if((`dv`.`observaciones` is null),'',concat(' (',`dv`.`observaciones`,')'))) order by `dv`.`id_detalle` ASC separator ' | ') AS `pedido` from (((((`venta` `v` join `detalle_venta` `dv` on((`dv`.`id_venta` = `v`.`id_venta`))) left join `producto` `p` on((`p`.`id_producto` = `dv`.`id_producto`))) left join `combo` `c` on((`c`.`id_combo` = `dv`.`id_combo`))) left join `mesa` `m` on((`m`.`id_mesa` = `v`.`id_mesa`))) left join `delivery` `d` on((`d`.`id_venta` = `v`.`id_venta`))) where ((`v`.`estado` in ('pendiente','en_proceso')) and ((`d`.`id_delivery` is null) or (`d`.`fecha_entrega_programada` <= curdate()))) group by `v`.`id_venta`,`v`.`tipo_venta`,`m`.`numero`,`v`.`estado`,`v`.`fecha_venta`;

-- ----------------------------------------------------------------------------
-- Vista: `v_pedidos_listos`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_pedidos_listos`;
CREATE OR REPLACE VIEW `v_pedidos_listos` AS select `v`.`id_venta` AS `id_venta`,`v`.`tipo_venta` AS `tipo_venta`,`m`.`numero` AS `mesa`,`e`.`nombre` AS `mesero`,`v`.`hora_listo` AS `hora_listo` from ((`venta` `v` left join `mesa` `m` on((`m`.`id_mesa` = `v`.`id_mesa`))) left join `empleado` `e` on((`e`.`id_empleado` = `v`.`id_empleado`))) where (`v`.`estado` = 'listo');

-- ----------------------------------------------------------------------------
-- Vista: `v_resumen_caja`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_resumen_caja`;
CREATE OR REPLACE VIEW `v_resumen_caja` AS select `c`.`id_caja` AS `id_caja`,`e`.`nombre` AS `cajero`,`c`.`estado` AS `estado`,`c`.`fecha_apertura` AS `fecha_apertura`,`c`.`fecha_cierre` AS `fecha_cierre`,`c`.`monto_inicial` AS `monto_inicial`,coalesce((select sum(`p`.`monto`) from (`pago` `p` join `metodo_pago` `mp` on((`mp`.`id_metodo` = `p`.`id_metodo`))) where ((`p`.`id_caja` = `c`.`id_caja`) and (`p`.`estado` = 'confirmado') and (`mp`.`es_efectivo` = 1))),0) AS `efectivo_cobrado`,`c`.`monto_esperado` AS `monto_esperado`,`c`.`monto_final` AS `monto_final`,`c`.`diferencia` AS `diferencia` from (`caja` `c` join `empleado` `e` on((`e`.`id_empleado` = `c`.`id_empleado`)));

-- ----------------------------------------------------------------------------
-- Vista: `v_ventas_diarias`
-- ----------------------------------------------------------------------------
DROP VIEW IF EXISTS `v_ventas_diarias`;
CREATE OR REPLACE VIEW `v_ventas_diarias` AS select cast(`venta`.`fecha_venta` as date) AS `dia`,`venta`.`tipo_venta` AS `tipo_venta`,count(0) AS `num_ventas`,sum(`venta`.`base_imponible`) AS `base_imponible`,sum(`venta`.`igv`) AS `igv`,sum(`venta`.`total`) AS `total` from `venta` where (`venta`.`estado` = 'finalizada') group by cast(`venta`.`fecha_venta` as date),`venta`.`tipo_venta`;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE=@OLD_TIME_ZONE;
