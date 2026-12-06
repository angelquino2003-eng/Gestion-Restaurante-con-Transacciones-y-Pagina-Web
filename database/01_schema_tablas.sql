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
-- 01. ESQUEMA DE TABLAS (22 TABLAS)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Tabla: `bitacora`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `bitacora`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bitacora` (
  `id_bitacora` int NOT NULL AUTO_INCREMENT,
  `id_empleado` int NOT NULL,
  `id_venta` int DEFAULT NULL,
  `tipo_accion` enum('venta','cancelacion','descuento','apertura_caja','cierre_caja','cambio_precio','pedido_listo','entrega','pago_confirmado','pago_rechazado','reembolso','emision_comprobante','anulacion_comprobante','incidente','reserva','otro') COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_bitacora`),
  KEY `idx_bitacora_fecha` (`fecha`),
  KEY `fk_bitacora_empleado` (`id_empleado`),
  KEY `fk_bitacora_venta` (`id_venta`),
  CONSTRAINT `fk_bitacora_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_bitacora_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `caja`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `caja`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `caja` (
  `id_caja` int NOT NULL AUTO_INCREMENT,
  `id_empleado` int NOT NULL,
  `fecha_apertura` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_cierre` datetime DEFAULT NULL,
  `monto_inicial` decimal(10,2) NOT NULL,
  `monto_esperado` decimal(10,2) DEFAULT NULL,
  `monto_final` decimal(10,2) DEFAULT NULL,
  `diferencia` decimal(10,2) GENERATED ALWAYS AS ((`monto_final` - `monto_esperado`)) STORED,
  `estado` enum('abierta','cerrada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'abierta',
  `observaciones` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `empleado_caja_abierta` int GENERATED ALWAYS AS (if((`estado` = _utf8mb4'abierta'),`id_empleado`,NULL)) STORED,
  PRIMARY KEY (`id_caja`),
  UNIQUE KEY `uq_caja_abierta_empleado` (`empleado_caja_abierta`),
  KEY `fk_caja_empleado` (`id_empleado`),
  CONSTRAINT `fk_caja_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `chk_caja_estado` CHECK ((((`estado` = _utf8mb4'abierta') and (`fecha_cierre` is null)) or ((`estado` = _utf8mb4'cerrada') and (`fecha_cierre` is not null) and (`monto_final` is not null) and (`monto_esperado` is not null)))),
  CONSTRAINT `chk_caja_monto_inicial` CHECK ((`monto_inicial` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `carrito_compras`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `carrito_compras`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `carrito_compras` (
  `id_carrito` int NOT NULL AUTO_INCREMENT,
  `id_cliente` int NOT NULL,
  `fecha_creacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_actualizacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `estado` enum('activo','abandonado','guardado','convertido') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'activo',
  PRIMARY KEY (`id_carrito`),
  KEY `fk_carrito_cliente` (`id_cliente`),
  CONSTRAINT `fk_carrito_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `cliente` (`id_cliente`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `categoria`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `categoria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categoria` (
  `id_categoria` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_categoria`),
  UNIQUE KEY `uq_categoria_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `cliente`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `cliente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cliente` (
  `id_cliente` int NOT NULL AUTO_INCREMENT,
  `tipo_cliente` enum('natural','empresa') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'natural',
  `nombre` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo_documento` enum('DNI','CE','PASAPORTE','RUC') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `numero_documento` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contacto` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `direccion_default` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_cliente`),
  UNIQUE KEY `uq_cliente_email` (`email`),
  UNIQUE KEY `uq_cliente_documento` (`tipo_documento`,`numero_documento`),
  CONSTRAINT `chk_cliente_dni` CHECK (((`tipo_documento` is null) or (`tipo_documento` <> _utf8mb4'DNI') or regexp_like(`numero_documento`,_utf8mb4'^[0-9]{8}$'))),
  CONSTRAINT `chk_cliente_doc_par` CHECK (((`tipo_documento` is null) = (`numero_documento` is null))),
  CONSTRAINT `chk_cliente_empresa` CHECK (((`tipo_cliente` <> _utf8mb4'empresa') or ((`tipo_documento` is not null) and (`tipo_documento` = _utf8mb4'RUC') and regexp_like(`numero_documento`,_utf8mb4'^[0-9]{11}$')))),
  CONSTRAINT `chk_cliente_natural` CHECK (((`tipo_cliente` <> _utf8mb4'natural') or (`tipo_documento` is null) or (`tipo_documento` in (_utf8mb4'DNI',_utf8mb4'CE',_utf8mb4'PASAPORTE')))),
  CONSTRAINT `chk_cliente_ruc` CHECK (((`tipo_documento` is null) or (`tipo_documento` <> _utf8mb4'RUC') or regexp_like(`numero_documento`,_utf8mb4'^[0-9]{11}$')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `combo`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `combo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `combo` (
  `id_combo` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL,
  `vigente_desde` date DEFAULT NULL,
  `vigente_hasta` date DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_combo`),
  UNIQUE KEY `uq_combo_nombre` (`nombre`),
  CONSTRAINT `chk_combo_precio` CHECK ((`precio` > 0)),
  CONSTRAINT `chk_combo_vigencia` CHECK (((`vigente_desde` is null) or (`vigente_hasta` is null) or (`vigente_hasta` >= `vigente_desde`)))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `combo_producto`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `combo_producto`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `combo_producto` (
  `id_combo` int NOT NULL,
  `id_producto` int NOT NULL,
  `cantidad` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_combo`,`id_producto`),
  KEY `idx_combo_producto_prod` (`id_producto`),
  CONSTRAINT `fk_combo_producto_combo` FOREIGN KEY (`id_combo`) REFERENCES `combo` (`id_combo`) ON DELETE CASCADE,
  CONSTRAINT `fk_combo_producto_prod` FOREIGN KEY (`id_producto`) REFERENCES `producto` (`id_producto`),
  CONSTRAINT `chk_combo_producto_cant` CHECK ((`cantidad` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `comprobante`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `comprobante`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comprobante` (
  `id_comprobante` int NOT NULL AUTO_INCREMENT,
  `id_venta` int NOT NULL,
  `tipo_comprobante` enum('boleta','factura') COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_serie` int NOT NULL,
  `numero` int NOT NULL,
  `fecha_emision` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `receptor_documento` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `receptor_nombre` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tasa_igv` decimal(5,2) NOT NULL,
  `base_imponible` decimal(10,2) NOT NULL,
  `igv` decimal(10,2) NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `estado` enum('emitido','anulado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'emitido',
  `motivo_anulacion` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `id_empleado` int NOT NULL,
  PRIMARY KEY (`id_comprobante`),
  UNIQUE KEY `uq_comprobante_venta` (`id_venta`),
  UNIQUE KEY `uq_comprobante_serie_numero` (`id_serie`,`numero`),
  KEY `fk_comprobante_empleado` (`id_empleado`),
  KEY `fk_comprobante_serie` (`id_serie`,`tipo_comprobante`),
  CONSTRAINT `fk_comprobante_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_comprobante_serie` FOREIGN KEY (`id_serie`, `tipo_comprobante`) REFERENCES `serie_comprobante` (`id_serie`, `tipo_comprobante`),
  CONSTRAINT `fk_comprobante_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`),
  CONSTRAINT `chk_comprobante_anulacion` CHECK (((`estado` <> _utf8mb4'anulado') or (`motivo_anulacion` is not null))),
  CONSTRAINT `chk_comprobante_factura` CHECK (((`tipo_comprobante` = _utf8mb4'boleta') or ((`receptor_documento` is not null) and regexp_like(`receptor_documento`,_utf8mb4'^[0-9]{11}$') and (`receptor_nombre` is not null)))),
  CONSTRAINT `chk_comprobante_total` CHECK ((`total` = (`base_imponible` + `igv`)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `delivery`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `delivery`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `delivery` (
  `id_delivery` int NOT NULL AUTO_INCREMENT,
  `id_venta` int NOT NULL,
  `id_repartidor` int DEFAULT NULL,
  `direccion_entrega` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `referencia` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefono_contacto` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_entrega_programada` date NOT NULL,
  `hora_estimada_entrega` time DEFAULT NULL,
  `hora_salida` datetime DEFAULT NULL,
  `hora_entrega_real` datetime DEFAULT NULL,
  `estado_delivery` enum('programado','asignado','en_ruta','entregado','fallido') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'programado',
  `motivo_fallo` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_delivery`),
  UNIQUE KEY `uq_delivery_venta` (`id_venta`),
  KEY `idx_delivery_fecha` (`fecha_entrega_programada`),
  KEY `fk_delivery_repartidor` (`id_repartidor`),
  CONSTRAINT `fk_delivery_repartidor` FOREIGN KEY (`id_repartidor`) REFERENCES `repartidor` (`id_repartidor`),
  CONSTRAINT `fk_delivery_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`),
  CONSTRAINT `chk_delivery_entregado` CHECK (((`estado_delivery` <> _utf8mb4'entregado') or (`hora_entrega_real` is not null))),
  CONSTRAINT `chk_delivery_fallo` CHECK (((`estado_delivery` <> _utf8mb4'fallido') or (`motivo_fallo` is not null))),
  CONSTRAINT `chk_delivery_repartidor` CHECK (((`estado_delivery` in (_utf8mb4'programado',_utf8mb4'fallido')) or (`id_repartidor` is not null)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `detalle_carrito`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `detalle_carrito`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `detalle_carrito` (
  `id_detalle_carrito` int NOT NULL AUTO_INCREMENT,
  `id_carrito` int NOT NULL,
  `id_producto` int DEFAULT NULL,
  `id_combo` int DEFAULT NULL,
  `cantidad` int NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `item_clave` varchar(12) COLLATE utf8mb4_unicode_ci GENERATED ALWAYS AS (if((`id_producto` is not null),concat(_utf8mb4'P',`id_producto`),concat(_utf8mb4'C',`id_combo`))) STORED,
  PRIMARY KEY (`id_detalle_carrito`),
  UNIQUE KEY `uq_carrito_item` (`id_carrito`,`item_clave`),
  KEY `fk_detcarrito_producto` (`id_producto`),
  KEY `fk_detcarrito_combo` (`id_combo`),
  CONSTRAINT `fk_detcarrito_carrito` FOREIGN KEY (`id_carrito`) REFERENCES `carrito_compras` (`id_carrito`) ON DELETE CASCADE,
  CONSTRAINT `fk_detcarrito_combo` FOREIGN KEY (`id_combo`) REFERENCES `combo` (`id_combo`),
  CONSTRAINT `fk_detcarrito_producto` FOREIGN KEY (`id_producto`) REFERENCES `producto` (`id_producto`),
  CONSTRAINT `chk_detcarrito_cantidad` CHECK ((`cantidad` > 0)),
  CONSTRAINT `chk_detcarrito_item` CHECK ((((`id_producto` is not null) + (`id_combo` is not null)) = 1)),
  CONSTRAINT `chk_detcarrito_precio` CHECK ((`precio_unitario` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `detalle_venta`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `detalle_venta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `detalle_venta` (
  `id_detalle` int NOT NULL AUTO_INCREMENT,
  `id_venta` int NOT NULL,
  `id_producto` int DEFAULT NULL,
  `id_combo` int DEFAULT NULL,
  `cantidad` int NOT NULL,
  `precio_unitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) GENERATED ALWAYS AS ((`cantidad` * `precio_unitario`)) STORED,
  `observaciones` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_detalle`),
  KEY `fk_detventa_venta` (`id_venta`),
  KEY `fk_detventa_producto` (`id_producto`),
  KEY `fk_detventa_combo` (`id_combo`),
  CONSTRAINT `fk_detventa_combo` FOREIGN KEY (`id_combo`) REFERENCES `combo` (`id_combo`),
  CONSTRAINT `fk_detventa_producto` FOREIGN KEY (`id_producto`) REFERENCES `producto` (`id_producto`),
  CONSTRAINT `fk_detventa_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`),
  CONSTRAINT `chk_detventa_cantidad` CHECK ((`cantidad` > 0)),
  CONSTRAINT `chk_detventa_item` CHECK ((((`id_producto` is not null) + (`id_combo` is not null)) = 1)),
  CONSTRAINT `chk_detventa_precio` CHECK ((`precio_unitario` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `empleado`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `empleado`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `empleado` (
  `id_empleado` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol` enum('gerente','cajero','mesero','cocina','admin') COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_empleado`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `incidente`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `incidente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `incidente` (
  `id_incidente` int NOT NULL AUTO_INCREMENT,
  `tipo` enum('robo_efectivo','robo_producto','cliente_sin_pago','delivery_no_entregado','faltante_caja','merma','otro') COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_venta` int DEFAULT NULL,
  `id_caja` int DEFAULT NULL,
  `id_producto` int DEFAULT NULL,
  `cantidad` int DEFAULT NULL,
  `id_empleado_reporta` int NOT NULL,
  `id_empleado_involucrado` int DEFAULT NULL,
  `id_repartidor` int DEFAULT NULL,
  `monto_perdida` decimal(10,2) NOT NULL,
  `monto_recuperado` decimal(10,2) NOT NULL DEFAULT '0.00',
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_incidente` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `estado` enum('reportado','en_investigacion','confirmado','descartado','recuperado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'reportado',
  `id_empleado_resuelve` int DEFAULT NULL,
  `fecha_resolucion` datetime DEFAULT NULL,
  `resolucion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_incidente`),
  KEY `idx_incidente_estado` (`estado`),
  KEY `idx_incidente_fecha` (`fecha_incidente`),
  KEY `fk_inc_venta` (`id_venta`),
  KEY `fk_inc_caja` (`id_caja`),
  KEY `fk_inc_producto` (`id_producto`),
  KEY `fk_inc_reporta` (`id_empleado_reporta`),
  KEY `fk_inc_involucrado` (`id_empleado_involucrado`),
  KEY `fk_inc_repartidor` (`id_repartidor`),
  KEY `fk_inc_resuelve` (`id_empleado_resuelve`),
  CONSTRAINT `fk_inc_caja` FOREIGN KEY (`id_caja`) REFERENCES `caja` (`id_caja`),
  CONSTRAINT `fk_inc_involucrado` FOREIGN KEY (`id_empleado_involucrado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_inc_producto` FOREIGN KEY (`id_producto`) REFERENCES `producto` (`id_producto`),
  CONSTRAINT `fk_inc_repartidor` FOREIGN KEY (`id_repartidor`) REFERENCES `repartidor` (`id_repartidor`),
  CONSTRAINT `fk_inc_reporta` FOREIGN KEY (`id_empleado_reporta`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_inc_resuelve` FOREIGN KEY (`id_empleado_resuelve`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_inc_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`),
  CONSTRAINT `chk_inc_caja` CHECK (((`tipo` <> _utf8mb4'faltante_caja') or (`id_caja` is not null))),
  CONSTRAINT `chk_inc_cantidad` CHECK (((`cantidad` is null) or (`cantidad` > 0))),
  CONSTRAINT `chk_inc_montos` CHECK (((`monto_perdida` >= 0) and (`monto_recuperado` >= 0) and (`monto_recuperado` <= `monto_perdida`))),
  CONSTRAINT `chk_inc_resolucion` CHECK (((`estado` in (_utf8mb4'reportado',_utf8mb4'en_investigacion')) or ((`id_empleado_resuelve` is not null) and (`fecha_resolucion` is not null)))),
  CONSTRAINT `chk_inc_venta` CHECK (((`tipo` not in (_utf8mb4'cliente_sin_pago',_utf8mb4'delivery_no_entregado')) or (`id_venta` is not null)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `mesa`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `mesa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mesa` (
  `id_mesa` int NOT NULL AUTO_INCREMENT,
  `numero` int NOT NULL,
  `capacidad` int NOT NULL DEFAULT '4',
  `estado` enum('libre','ocupada','reservada','inactiva') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'libre',
  PRIMARY KEY (`id_mesa`),
  UNIQUE KEY `uq_mesa_numero` (`numero`),
  CONSTRAINT `chk_mesa_capacidad` CHECK ((`capacidad` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `metodo_pago`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `metodo_pago`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `metodo_pago` (
  `id_metodo` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `es_efectivo` tinyint(1) NOT NULL DEFAULT '0',
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_metodo`),
  UNIQUE KEY `uq_metodo_pago_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `pago`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `pago`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pago` (
  `id_pago` int NOT NULL AUTO_INCREMENT,
  `id_venta` int NOT NULL,
  `id_metodo` int NOT NULL,
  `id_caja` int DEFAULT NULL,
  `monto` decimal(10,2) NOT NULL,
  `monto_recibido` decimal(10,2) DEFAULT NULL,
  `estado` enum('pendiente','confirmado','rechazado','reembolsado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `codigo_operacion` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `motivo_rechazo` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `id_empleado` int DEFAULT NULL,
  `fecha_pago` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_revision` datetime DEFAULT NULL,
  PRIMARY KEY (`id_pago`),
  UNIQUE KEY `uq_pago_operacion` (`id_metodo`,`codigo_operacion`),
  KEY `idx_pago_estado` (`estado`),
  KEY `fk_pago_venta` (`id_venta`),
  KEY `fk_pago_caja` (`id_caja`),
  KEY `fk_pago_empleado` (`id_empleado`),
  CONSTRAINT `fk_pago_caja` FOREIGN KEY (`id_caja`) REFERENCES `caja` (`id_caja`),
  CONSTRAINT `fk_pago_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_pago_metodo` FOREIGN KEY (`id_metodo`) REFERENCES `metodo_pago` (`id_metodo`),
  CONSTRAINT `fk_pago_venta` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id_venta`),
  CONSTRAINT `chk_pago_monto` CHECK ((`monto` > 0)),
  CONSTRAINT `chk_pago_rechazo` CHECK (((`estado` <> _utf8mb4'rechazado') or (`motivo_rechazo` is not null))),
  CONSTRAINT `chk_pago_recibido` CHECK (((`monto_recibido` is null) or (`monto_recibido` >= `monto`))),
  CONSTRAINT `chk_pago_revision` CHECK (((`estado` = _utf8mb4'pendiente') or ((`id_empleado` is not null) and (`fecha_revision` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `producto`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `producto`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `producto` (
  `id_producto` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descripcion` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `id_categoria` int NOT NULL,
  `precio` decimal(10,2) NOT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_producto`),
  KEY `idx_producto_categoria` (`id_categoria`),
  CONSTRAINT `fk_producto_categoria` FOREIGN KEY (`id_categoria`) REFERENCES `categoria` (`id_categoria`),
  CONSTRAINT `chk_producto_precio` CHECK ((`precio` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `repartidor`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `repartidor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `repartidor` (
  `id_repartidor` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `placa` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_repartidor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `reserva`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `reserva`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reserva` (
  `id_reserva` int NOT NULL AUTO_INCREMENT,
  `id_cliente` int DEFAULT NULL,
  `nombre_contacto` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_mesa` int DEFAULT NULL,
  `fecha_reserva` datetime NOT NULL,
  `num_personas` int NOT NULL,
  `estado` enum('pendiente','confirmada','cumplida','cancelada','no_show') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `notas` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_creacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_reserva`),
  KEY `idx_reserva_fecha` (`fecha_reserva`),
  KEY `fk_reserva_cliente` (`id_cliente`),
  KEY `fk_reserva_mesa` (`id_mesa`),
  CONSTRAINT `fk_reserva_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `cliente` (`id_cliente`),
  CONSTRAINT `fk_reserva_mesa` FOREIGN KEY (`id_mesa`) REFERENCES `mesa` (`id_mesa`),
  CONSTRAINT `chk_reserva_personas` CHECK ((`num_personas` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `serie_comprobante`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `serie_comprobante`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `serie_comprobante` (
  `id_serie` int NOT NULL AUTO_INCREMENT,
  `tipo_comprobante` enum('boleta','factura') COLLATE utf8mb4_unicode_ci NOT NULL,
  `serie` char(4) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ultimo_numero` int NOT NULL DEFAULT '0',
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_serie`),
  UNIQUE KEY `uq_serie` (`serie`),
  UNIQUE KEY `uq_serie_tipo` (`id_serie`,`tipo_comprobante`),
  CONSTRAINT `chk_serie_numero` CHECK ((`ultimo_numero` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `usuario`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `usuario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `username` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rol` enum('GERENTE','CAJERA','MESERO','COCINA','REPARTIDOR','CLIENTE','ADMIN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_empleado` int DEFAULT NULL,
  `id_cliente` int DEFAULT NULL,
  `id_repartidor` int DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_creacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `username` (`username`),
  KEY `fk_usuario_empleado` (`id_empleado`),
  KEY `fk_usuario_cliente` (`id_cliente`),
  KEY `idx_usuario_rol` (`rol`),
  KEY `fk_usuario_repartidor` (`id_repartidor`),
  CONSTRAINT `fk_usuario_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `cliente` (`id_cliente`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_usuario_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_usuario_repartidor` FOREIGN KEY (`id_repartidor`) REFERENCES `repartidor` (`id_repartidor`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Tabla: `venta`
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `venta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `venta` (
  `id_venta` int NOT NULL AUTO_INCREMENT,
  `fecha_venta` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `tipo_venta` enum('presencial','delivery') COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendiente_pago','pendiente','en_proceso','listo','entregado','finalizada','cancelado','perdida') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `id_cliente` int DEFAULT NULL,
  `id_empleado` int DEFAULT NULL,
  `id_mesa` int DEFAULT NULL,
  `id_reserva` int DEFAULT NULL,
  `id_caja` int DEFAULT NULL,
  `id_carrito` int DEFAULT NULL,
  `hora_listo` datetime DEFAULT NULL,
  `monto_items` decimal(10,2) NOT NULL DEFAULT '0.00',
  `descuento` decimal(10,2) NOT NULL DEFAULT '0.00',
  `motivo_descuento` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costo_delivery` decimal(10,2) NOT NULL DEFAULT '0.00',
  `tasa_igv` decimal(5,2) NOT NULL DEFAULT '18.00',
  `total` decimal(10,2) GENERATED ALWAYS AS ((greatest((`monto_items` - `descuento`),0) + `costo_delivery`)) STORED,
  `base_imponible` decimal(10,2) GENERATED ALWAYS AS (round((`total` / (1 + (`tasa_igv` / 100))),2)) STORED,
  `igv` decimal(10,2) GENERATED ALWAYS AS ((`total` - `base_imponible`)) STORED,
  `motivo_cancelacion` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_venta`),
  UNIQUE KEY `uq_venta_carrito` (`id_carrito`),
  KEY `idx_venta_fecha` (`fecha_venta`),
  KEY `idx_venta_estado` (`estado`,`fecha_venta`),
  KEY `fk_venta_cliente` (`id_cliente`),
  KEY `fk_venta_empleado` (`id_empleado`),
  KEY `fk_venta_mesa` (`id_mesa`),
  KEY `fk_venta_reserva` (`id_reserva`),
  KEY `fk_venta_caja` (`id_caja`),
  CONSTRAINT `fk_venta_caja` FOREIGN KEY (`id_caja`) REFERENCES `caja` (`id_caja`),
  CONSTRAINT `fk_venta_carrito` FOREIGN KEY (`id_carrito`) REFERENCES `carrito_compras` (`id_carrito`),
  CONSTRAINT `fk_venta_cliente` FOREIGN KEY (`id_cliente`) REFERENCES `cliente` (`id_cliente`),
  CONSTRAINT `fk_venta_empleado` FOREIGN KEY (`id_empleado`) REFERENCES `empleado` (`id_empleado`),
  CONSTRAINT `fk_venta_mesa` FOREIGN KEY (`id_mesa`) REFERENCES `mesa` (`id_mesa`),
  CONSTRAINT `fk_venta_reserva` FOREIGN KEY (`id_reserva`) REFERENCES `reserva` (`id_reserva`),
  CONSTRAINT `chk_venta_cancelacion` CHECK (((`estado` <> _utf8mb4'cancelado') or (`motivo_cancelacion` is not null))),
  CONSTRAINT `chk_venta_descuento` CHECK (((`descuento` = 0) or (`motivo_descuento` is not null))),
  CONSTRAINT `chk_venta_montos` CHECK (((`monto_items` >= 0) and (`descuento` >= 0) and (`costo_delivery` >= 0) and (`tasa_igv` between 0 and 100) and ((`monto_items` = 0) or (`descuento` <= `monto_items`)))),
  CONSTRAINT `chk_venta_tipo` CHECK ((((`tipo_venta` = _utf8mb4'presencial') and (`id_mesa` is not null) and (`id_empleado` is not null) and (`id_caja` is not null) and (`id_carrito` is null) and (`costo_delivery` = 0)) or ((`tipo_venta` = _utf8mb4'delivery') and (`id_mesa` is null) and (`id_cliente` is not null))))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE=@OLD_TIME_ZONE;
