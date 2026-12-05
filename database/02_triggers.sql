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
-- 02. TRIGGERS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Trigger: `trg_detalle_venta_ai`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_detalle_venta_ai`;
DELIMITER $$
CREATE TRIGGER `trg_detalle_venta_ai` AFTER INSERT ON `detalle_venta` FOR EACH ROW BEGIN
  UPDATE venta
     SET monto_items = (SELECT COALESCE(SUM(subtotal), 0) FROM detalle_venta WHERE id_venta = NEW.id_venta)
   WHERE id_venta = NEW.id_venta;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_detalle_venta_au`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_detalle_venta_au`;
DELIMITER $$
CREATE TRIGGER `trg_detalle_venta_au` AFTER UPDATE ON `detalle_venta` FOR EACH ROW BEGIN
  UPDATE venta
     SET monto_items = (SELECT COALESCE(SUM(subtotal), 0) FROM detalle_venta WHERE id_venta = NEW.id_venta)
   WHERE id_venta = NEW.id_venta;
  IF OLD.id_venta <> NEW.id_venta THEN
    UPDATE venta
       SET monto_items = (SELECT COALESCE(SUM(subtotal), 0) FROM detalle_venta WHERE id_venta = OLD.id_venta)
     WHERE id_venta = OLD.id_venta;
  END IF;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_detalle_venta_ad`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_detalle_venta_ad`;
DELIMITER $$
CREATE TRIGGER `trg_detalle_venta_ad` AFTER DELETE ON `detalle_venta` FOR EACH ROW BEGIN
  UPDATE venta
     SET monto_items = (SELECT COALESCE(SUM(subtotal), 0) FROM detalle_venta WHERE id_venta = OLD.id_venta)
   WHERE id_venta = OLD.id_venta;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_incidente_ai`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_incidente_ai`;
DELIMITER $$
CREATE TRIGGER `trg_incidente_ai` AFTER INSERT ON `incidente` FOR EACH ROW BEGIN
  IF NEW.tipo IN ('cliente_sin_pago','delivery_no_entregado') AND NEW.id_venta IS NOT NULL THEN
    UPDATE venta SET estado = 'perdida'
     WHERE id_venta = NEW.id_venta AND estado NOT IN ('finalizada','cancelado','perdida');
  END IF;
  INSERT INTO bitacora (id_empleado, id_venta, tipo_accion, descripcion)
  VALUES (NEW.id_empleado_reporta, NEW.id_venta, 'incidente',
          CONCAT('Incidente #', NEW.id_incidente, ' (', NEW.tipo, '), pérdida S/ ', NEW.monto_perdida));
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_usuario_bi`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_usuario_bi`;
DELIMITER $$
CREATE TRIGGER `trg_usuario_bi` BEFORE INSERT ON `usuario` FOR EACH ROW BEGIN
    IF NEW.rol IN ('GERENTE', 'CAJERA', 'MESERO', 'COCINA', 'ADMIN')
       AND (NEW.id_empleado IS NULL OR NEW.id_cliente IS NOT NULL OR NEW.id_repartidor IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GERENTE, CAJERA, MESERO, COCINA o ADMIN requiere id_empleado y debe tener id_cliente e id_repartidor en NULL';
    END IF;

    IF NEW.rol = 'CLIENTE'
       AND (NEW.id_cliente IS NULL OR NEW.id_empleado IS NOT NULL OR NEW.id_repartidor IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'CLIENTE requiere id_cliente y debe tener id_empleado e id_repartidor en NULL';
    END IF;

    IF NEW.rol = 'REPARTIDOR'
       AND (NEW.id_repartidor IS NULL OR NEW.id_empleado IS NOT NULL OR NEW.id_cliente IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'REPARTIDOR requiere id_repartidor y debe tener id_empleado e id_cliente en NULL';
    END IF;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_usuario_bu`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_usuario_bu`;
DELIMITER $$
CREATE TRIGGER `trg_usuario_bu` BEFORE UPDATE ON `usuario` FOR EACH ROW BEGIN
    IF NEW.rol IN ('GERENTE', 'CAJERA', 'MESERO', 'COCINA', 'ADMIN')
       AND (NEW.id_empleado IS NULL OR NEW.id_cliente IS NOT NULL OR NEW.id_repartidor IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'GERENTE, CAJERA, MESERO, COCINA o ADMIN requiere id_empleado y debe tener id_cliente e id_repartidor en NULL';
    END IF;

    IF NEW.rol = 'CLIENTE'
       AND (NEW.id_cliente IS NULL OR NEW.id_empleado IS NOT NULL OR NEW.id_repartidor IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'CLIENTE requiere id_cliente y debe tener id_empleado e id_repartidor en NULL';
    END IF;

    IF NEW.rol = 'REPARTIDOR'
       AND (NEW.id_repartidor IS NULL OR NEW.id_empleado IS NOT NULL OR NEW.id_cliente IS NOT NULL) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'REPARTIDOR requiere id_repartidor y debe tener id_empleado e id_cliente en NULL';
    END IF;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_venta_ai`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_venta_ai`;
DELIMITER $$
CREATE TRIGGER `trg_venta_ai` AFTER INSERT ON `venta` FOR EACH ROW BEGIN
  IF NEW.id_mesa IS NOT NULL AND NEW.estado NOT IN ('finalizada','cancelado','perdida') THEN
    UPDATE mesa SET estado = 'ocupada' WHERE id_mesa = NEW.id_mesa AND estado IN ('libre','reservada');
  END IF;
END$$
DELIMITER ;

-- ----------------------------------------------------------------------------
-- Trigger: `trg_venta_au`
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS `trg_venta_au`;
DELIMITER $$
CREATE TRIGGER `trg_venta_au` AFTER UPDATE ON `venta` FOR EACH ROW BEGIN
  IF NEW.id_mesa IS NOT NULL
     AND OLD.estado <> NEW.estado
     AND NEW.estado IN ('finalizada','cancelado','perdida') THEN
    UPDATE mesa
       SET estado = 'libre'
     WHERE id_mesa = NEW.id_mesa
       AND estado = 'ocupada'
       AND NOT EXISTS (SELECT 1 FROM venta
                        WHERE id_mesa = NEW.id_mesa
                          AND id_venta <> NEW.id_venta
                          AND estado NOT IN ('finalizada','cancelado','perdida'));
  END IF;
END$$
DELIMITER ;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE=@OLD_TIME_ZONE;
