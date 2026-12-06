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
-- 03. PROCEDIMIENTOS ALMACENADOS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Procedimiento: `sp_cerrar_caja`
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS `sp_cerrar_caja`;
DELIMITER $$
CREATE PROCEDURE `sp_cerrar_caja`(
  IN p_id_caja        INT,
  IN p_monto_contado  DECIMAL(10,2),
  IN p_id_empleado    INT)
BEGIN
  DECLARE v_estado   VARCHAR(10) DEFAULT NULL;
  DECLARE v_inicial  DECIMAL(10,2) DEFAULT 0;
  DECLARE v_dueno    INT DEFAULT NULL;
  DECLARE v_efectivo DECIMAL(10,2) DEFAULT 0;
  DECLARE v_esperado DECIMAL(10,2) DEFAULT 0;

  SELECT estado, monto_inicial, id_empleado INTO v_estado, v_inicial, v_dueno
    FROM caja WHERE id_caja = p_id_caja FOR UPDATE;

  IF v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La caja no existe';
  END IF;
  IF v_estado <> 'abierta' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La caja ya está cerrada';
  END IF;
  IF p_monto_contado < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El monto contado no puede ser negativo';
  END IF;

  SELECT COALESCE(SUM(p.monto), 0) INTO v_efectivo
    FROM pago p
    JOIN metodo_pago mp ON mp.id_metodo = p.id_metodo
   WHERE p.id_caja = p_id_caja AND p.estado = 'confirmado' AND mp.es_efectivo = 1;

  SET v_esperado = v_inicial + v_efectivo;

  UPDATE caja
     SET estado = 'cerrada', fecha_cierre = NOW(),
         monto_esperado = v_esperado, monto_final = p_monto_contado
   WHERE id_caja = p_id_caja;

  INSERT INTO bitacora (id_empleado, tipo_accion, descripcion)
  VALUES (p_id_empleado, 'cierre_caja',
          CONCAT('Caja #', p_id_caja, ': esperado S/ ', v_esperado, ', contado S/ ', p_monto_contado));

  IF p_monto_contado < v_esperado THEN
    INSERT INTO incidente (tipo, id_caja, id_empleado_reporta, id_empleado_involucrado, monto_perdida, descripcion)
    VALUES ('faltante_caja', p_id_caja, p_id_empleado, v_dueno, v_esperado - p_monto_contado,
            CONCAT('Faltante detectado al cerrar la caja #', p_id_caja));
  END IF;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Procedimiento: `sp_emitir_comprobante`
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS `sp_emitir_comprobante`;
DELIMITER $$
CREATE PROCEDURE `sp_emitir_comprobante`(
  IN  p_id_venta    INT,
  IN  p_tipo        VARCHAR(10),
  IN  p_id_empleado INT,
  OUT p_id_comprobante INT)
BEGIN
  DECLARE v_estado       VARCHAR(20) DEFAULT NULL;
  DECLARE v_id_cliente   INT DEFAULT NULL;
  DECLARE v_tasa         DECIMAL(5,2) DEFAULT NULL;
  DECLARE v_base         DECIMAL(10,2) DEFAULT NULL;
  DECLARE v_igv          DECIMAL(10,2) DEFAULT NULL;
  DECLARE v_total        DECIMAL(10,2) DEFAULT NULL;
  DECLARE v_tipo_cliente VARCHAR(10) DEFAULT NULL;
  DECLARE v_documento    VARCHAR(15) DEFAULT NULL;
  DECLARE v_nombre       VARCHAR(150) DEFAULT NULL;
  DECLARE v_id_serie     INT DEFAULT NULL;
  DECLARE v_numero       INT DEFAULT NULL;

  IF p_tipo NOT IN ('boleta','factura') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tipo de comprobante inválido (boleta o factura)';
  END IF;

  SELECT estado, id_cliente, tasa_igv, base_imponible, igv, total
    INTO v_estado, v_id_cliente, v_tasa, v_base, v_igv, v_total
    FROM venta WHERE id_venta = p_id_venta FOR UPDATE;

  IF v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no existe';
  END IF;
  IF v_estado IN ('cancelado','perdida') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No se emite comprobante para una venta cancelada o perdida';
  END IF;
  IF v_total <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La venta no tiene monto para facturar';
  END IF;

  IF v_id_cliente IS NOT NULL THEN
    SELECT tipo_cliente, numero_documento, nombre
      INTO v_tipo_cliente, v_documento, v_nombre
      FROM cliente WHERE id_cliente = v_id_cliente;
  END IF;

  IF p_tipo = 'factura' AND (v_tipo_cliente IS NULL OR v_tipo_cliente <> 'empresa') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La factura requiere un cliente de tipo empresa con RUC';
  END IF;

  SELECT id_serie INTO v_id_serie
    FROM serie_comprobante
   WHERE tipo_comprobante = p_tipo AND activo = 1
   ORDER BY id_serie LIMIT 1 FOR UPDATE;

  IF v_id_serie IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No hay una serie activa para ese tipo de comprobante';
  END IF;

  UPDATE serie_comprobante SET ultimo_numero = ultimo_numero + 1 WHERE id_serie = v_id_serie;
  SELECT ultimo_numero INTO v_numero FROM serie_comprobante WHERE id_serie = v_id_serie;

  INSERT INTO comprobante (id_venta, tipo_comprobante, id_serie, numero, receptor_documento, receptor_nombre,
                           tasa_igv, base_imponible, igv, total, id_empleado)
  VALUES (p_id_venta, p_tipo, v_id_serie, v_numero, v_documento, v_nombre,
          v_tasa, v_base, v_igv, v_total, p_id_empleado);

  SET p_id_comprobante = LAST_INSERT_ID();

  INSERT INTO bitacora (id_empleado, id_venta, tipo_accion, descripcion)
  VALUES (p_id_empleado, p_id_venta, 'emision_comprobante', CONCAT(p_tipo, ' emitida, correlativo ', v_numero));
END$$
DELIMITER ;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE=@OLD_TIME_ZONE;
