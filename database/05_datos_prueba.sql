-- MySQL dump 10.13  Distrib 8.0.44, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: restaurante_ventas_v2
-- ------------------------------------------------------
-- Server version	8.0.44

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `bitacora`
--

LOCK TABLES `bitacora` WRITE;
/*!40000 ALTER TABLE `bitacora` DISABLE KEYS */;
INSERT INTO `bitacora` VALUES (2,6,NULL,'apertura_caja','Apertura de caja diaria con S/ 200.00','2026-12-05 08:30:00'),(3,2,3,'venta','Venta presencial registrada en mesa 2','2026-12-05 12:50:00'),(4,3,4,'venta','Venta presencial registrada en mesa 4','2026-12-05 13:40:00'),(5,6,5,'emision_comprobante','Emisión de factura F001-1 por venta #5','2026-12-05 16:09:00');
/*!40000 ALTER TABLE `bitacora` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `caja`
--

LOCK TABLES `caja` WRITE;
/*!40000 ALTER TABLE `caja` DISABLE KEYS */;
INSERT INTO `caja` (`id_caja`, `id_empleado`, `fecha_apertura`, `fecha_cierre`, `monto_inicial`, `monto_esperado`, `monto_final`, `estado`, `observaciones`) VALUES (1,6,'2026-12-04 08:30:00','2026-12-04 22:30:00',200.00,545.00,545.00,'cerrada','Cierre sin novedades'),(2,6,'2026-12-05 08:30:00',NULL,200.00,NULL,NULL,'abierta','Turno diario en curso');
/*!40000 ALTER TABLE `caja` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `carrito_compras`
--

LOCK TABLES `carrito_compras` WRITE;
/*!40000 ALTER TABLE `carrito_compras` DISABLE KEYS */;
INSERT INTO `carrito_compras` VALUES (1,1,'2026-12-05 17:00:00','2026-12-05 17:10:00','activo');
/*!40000 ALTER TABLE `carrito_compras` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `categoria`
--

LOCK TABLES `categoria` WRITE;
/*!40000 ALTER TABLE `categoria` DISABLE KEYS */;
INSERT INTO `categoria` VALUES (1,'Entradas y Piqueos',1),(2,'Ceviches y Tiraditos',1),(3,'Platos Criollos',1),(4,'Parrillas y Carnes',1),(5,'Pastas y Arroces',1),(6,'Bebidas y Refrescos',1),(7,'Postres',1),(8,'Guarniciones y Extras',1);
/*!40000 ALTER TABLE `categoria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `cliente`
--

LOCK TABLES `cliente` WRITE;
/*!40000 ALTER TABLE `cliente` DISABLE KEYS */;
INSERT INTO `cliente` VALUES (1,'natural','Sofía Benítez Castro','DNI','45678912',NULL,'991234501','sofia.benitez@correo.pe','Av. Pardo 420, Dpto 502, Miraflores','2026-08-10 12:15:00'),(2,'natural','Ricardo Navarro Díaz','DNI','46812359',NULL,'991234502','ricardo.navarro@correo.pe','Calle Schell 280, Miraflores','2026-09-03 18:40:00'),(3,'empresa','Inversiones Pacífico S.A.C.','RUC','20548796321','Área de Logística','991234503','logistica@pacifico.pe','Av. Javier Prado Este 1850, San Isidro','2026-09-18 10:20:00'),(4,'natural','Camila Espinoza Herrera','DNI','71234568',NULL,'991234504','camila.espinoza@correo.pe','Jr. Colón 315, Barranco','2026-10-05 14:10:00'),(5,'natural','Mateo Guzmán Ríos','DNI','43987651',NULL,'991234505','mateo.guzman@correo.pe','Av. Angamos Oeste 940, Miraflores','2026-11-12 19:05:00'),(6,'empresa','Constructora Andina E.I.R.L.','RUC','20601478523','Administración','991234506','administracion@andina.pe','Av. República de Panamá 3410, San Isidro','2026-11-20 11:30:00');
/*!40000 ALTER TABLE `cliente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `combo`
--

LOCK TABLES `combo` WRITE;
/*!40000 ALTER TABLE `combo` DISABLE KEYS */;
INSERT INTO `combo` VALUES (1,'Menú Criollo Ejecutivo','Causa limeña + Lomo saltado tradicional + Vaso de chicha morada',48.00,'2026-01-01','2026-12-31',1),(2,'Dúo Marino','Ceviche clásico de pescado + Tequeños de queso andino + 2 Limonadas frozen',62.00,'2026-01-01','2026-12-31',1),(3,'Combo Parrillero Dúo','Bife angosto a la parrilla + Pechuga a la parrilla + Jarra de chicha 1L',89.00,'2026-01-01','2026-12-31',1),(4,'Combo Familiar Brasa','Pollo a la brasa entero + Porción de papas fritas extra + Jarra de chicha 1L',92.00,'2026-01-01','2026-12-31',1);
/*!40000 ALTER TABLE `combo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `combo_producto`
--

LOCK TABLES `combo_producto` WRITE;
/*!40000 ALTER TABLE `combo_producto` DISABLE KEYS */;
INSERT INTO `combo_producto` VALUES (1,1,1),(1,16,1),(1,39,1),(2,4,1),(2,9,1),(2,40,2),(3,24,1),(3,25,1),(3,38,1),(4,23,1),(4,38,1),(4,52,1);
/*!40000 ALTER TABLE `combo_producto` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `comprobante`
--

LOCK TABLES `comprobante` WRITE;
/*!40000 ALTER TABLE `comprobante` DISABLE KEYS */;
INSERT INTO `comprobante` VALUES (1,1,'boleta',1,1,'2026-12-04 13:51:00','46812359','Ricardo Navarro Díaz',18.00,84.75,15.25,100.00,'emitido',NULL,6),(2,2,'boleta',1,2,'2026-12-04 19:56:00','46812359','Ricardo Navarro Díaz',18.00,70.34,12.66,83.00,'emitido',NULL,6),(3,3,'boleta',1,3,'2026-12-05 13:26:00',NULL,'Cliente Mostrador',18.00,68.64,12.36,81.00,'emitido',NULL,6),(4,5,'factura',2,1,'2026-12-05 16:09:00','20548796321','Inversiones Pacífico S.A.C.',18.00,63.56,11.44,75.00,'emitido',NULL,6);
/*!40000 ALTER TABLE `comprobante` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `delivery`
--

LOCK TABLES `delivery` WRITE;
/*!40000 ALTER TABLE `delivery` DISABLE KEYS */;
INSERT INTO `delivery` VALUES (1,2,1,'Calle Schell 280, Miraflores','Edificio frente al parque','991234502','2026-12-04','20:05:00','2026-12-04 19:46:00','2026-12-04 20:05:00','entregado',NULL),(2,5,2,'Av. Pardo 420, Dpto 502, Miraflores','Portería azul, timbre 502','991234501','2026-12-05','16:45:00','2026-12-05 16:25:00',NULL,'en_ruta',NULL);
/*!40000 ALTER TABLE `delivery` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `detalle_carrito`
--

LOCK TABLES `detalle_carrito` WRITE;
/*!40000 ALTER TABLE `detalle_carrito` DISABLE KEYS */;
INSERT INTO `detalle_carrito` (`id_detalle_carrito`, `id_carrito`, `id_producto`, `id_combo`, `cantidad`, `precio_unitario`) VALUES (1,1,16,NULL,1,42.00),(2,1,40,NULL,2,10.50);
/*!40000 ALTER TABLE `detalle_carrito` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `detalle_venta`
--

LOCK TABLES `detalle_venta` WRITE;
/*!40000 ALTER TABLE `detalle_venta` DISABLE KEYS */;
INSERT INTO `detalle_venta` (`id_detalle`, `id_venta`, `id_producto`, `id_combo`, `cantidad`, `precio_unitario`, `observaciones`) VALUES (1,1,16,NULL,1,42.00,'Término medio'),(2,1,17,NULL,1,33.00,NULL),(3,1,38,NULL,1,16.00,NULL),(4,1,54,NULL,1,9.00,'Porción promocional'),(5,2,9,NULL,2,34.00,'Sin ají limo picante'),(6,2,42,NULL,1,8.00,'Botella extra'),(7,3,22,NULL,2,24.50,'Pierna encuentro'),(8,3,32,NULL,1,27.00,NULL),(9,3,39,NULL,1,5.00,NULL),(10,4,24,NULL,1,54.00,'Bien cocido'),(11,4,16,NULL,1,42.00,NULL),(12,5,31,NULL,1,39.50,NULL),(13,5,17,NULL,1,33.50,NULL),(14,6,17,NULL,1,33.00,NULL);
/*!40000 ALTER TABLE `detalle_venta` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `empleado`
--

LOCK TABLES `empleado` WRITE;
/*!40000 ALTER TABLE `empleado` DISABLE KEYS */;
INSERT INTO `empleado` VALUES (1,'Carlos Mendoza Quispe','mesero','987654321',1,'2025-03-10 09:00:00'),(2,'Valeria Huamán Torres','mesero','987654322',1,'2025-04-15 09:00:00'),(3,'Diego Ramírez Flores','mesero','987654323',1,'2025-06-01 09:00:00'),(4,'Lucía Paredes Rojas','mesero','987654324',1,'2025-08-20 09:00:00'),(5,'Sebastián Chávez León','mesero','987654325',1,'2026-01-12 09:00:00'),(6,'Mariana Salazar Vega','cajero','987654326',1,'2025-02-01 08:30:00'),(7,'Jorge Castillo Nuñez','gerente','987654327',1,'2024-11-01 08:00:00'),(8,'Andrea Silva Morales','admin','987654328',1,'2024-10-15 08:00:00'),(9,'Renzo Delgado Castro','cocina','987654329',1,'2025-05-05 08:30:00');
/*!40000 ALTER TABLE `empleado` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `incidente`
--

LOCK TABLES `incidente` WRITE;
/*!40000 ALTER TABLE `incidente` DISABLE KEYS */;
INSERT INTO `incidente` VALUES (1,'otro',6,2,17,1,4,NULL,NULL,0.00,0.00,'Cliente canceló pedido antes de iniciar cocción','2026-12-05 14:20:00','descartado',7,'2026-12-05 14:22:00','Cancelación a tiempo sin merma');
/*!40000 ALTER TABLE `incidente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `mesa`
--

LOCK TABLES `mesa` WRITE;
/*!40000 ALTER TABLE `mesa` DISABLE KEYS */;
INSERT INTO `mesa` VALUES (1,1,2,'libre'),(2,2,2,'ocupada'),(3,3,4,'libre'),(4,4,4,'ocupada'),(5,5,4,'reservada'),(6,6,6,'libre'),(7,7,6,'ocupada'),(8,8,8,'libre'),(9,9,2,'libre'),(10,10,4,'inactiva');
/*!40000 ALTER TABLE `mesa` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `metodo_pago`
--

LOCK TABLES `metodo_pago` WRITE;
/*!40000 ALTER TABLE `metodo_pago` DISABLE KEYS */;
INSERT INTO `metodo_pago` VALUES (1,'Efectivo',1,1),(2,'Yape',0,1),(3,'Plin',0,1),(4,'Tarjeta Visa / Mastercard',0,1),(5,'Transferencia Bancaria',0,1);
/*!40000 ALTER TABLE `metodo_pago` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `pago`
--

LOCK TABLES `pago` WRITE;
/*!40000 ALTER TABLE `pago` DISABLE KEYS */;
INSERT INTO `pago` VALUES (1,1,1,1,100.00,100.00,'confirmado','EF-20261204-001',NULL,6,'2026-12-04 13:50:00','2026-12-04 13:50:00'),(2,2,2,1,83.00,83.00,'confirmado','YAPE-987112',NULL,6,'2026-12-04 19:55:00','2026-12-04 19:55:00'),(3,3,4,2,81.00,81.00,'confirmado','VISA-441982',NULL,6,'2026-12-05 13:25:00','2026-12-05 13:25:00'),(4,5,3,2,75.00,75.00,'confirmado','PLIN-553910',NULL,6,'2026-12-05 16:08:00','2026-12-05 16:08:00');
/*!40000 ALTER TABLE `pago` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `producto`
--

LOCK TABLES `producto` WRITE;
/*!40000 ALTER TABLE `producto` DISABLE KEYS */;
INSERT INTO `producto` VALUES (1,'Causa Limeña de Pollo','Papa amarilla sazonada con ají amarillo, palta y pollo deshilachado',1,18.50,1),(2,'Causa de Langostinos','Papa amarilla con palta, langostinos salteados y salsa golf',1,24.00,1),(3,'Papa a la Huancaína','Rodajas de papa sancochada bañadas en crema de ají amarillo y queso fresco',1,16.00,1),(4,'Tequeños de Queso Andino (6 und)','Crujientes tequeños rellenos de queso fresco con salsa de palta',1,17.50,1),(5,'Tequeños de Lomo Saltado (6 und)','Rellenos de jugoso lomo saltado con guacamole artesanal',1,22.00,1),(6,'Anticuchos de Corazón','Dos brochetas de corazón de res marinadas en ají panca con papa y choclo',1,25.00,1),(7,'Chicharrón de Calamar','Trozos de calamar apanados al estilo marino con yucas y salsa tártara',1,26.50,1),(8,'Choritos a la Chalaca','Mejillones frescos con sarza criolla de cebolla, tomate, choclo y limón',1,23.00,1),(9,'Ceviche Clásico de Pescado','Pesca del día marinada en limón, ají limo, cebolla morada y camote',2,34.00,1),(10,'Ceviche Mixto al Ají Limo','Pescado fresco, langostinos, calamar y conchas negras en leche de tigre',2,39.00,1),(11,'Ceviche de Conchas Negras','Sabroso ceviche norteño con intensa leche de tigre y cancha serrana',2,41.00,1),(12,'Tiradito al Ají Amarillo','Finas láminas de pescado en crema fresca de ají amarillo y limón',2,35.00,1),(13,'Tiradito Tricolor','Combinación de cremas de ají amarillo, rocoto y culantro sobre pescado fresco',2,37.50,1),(14,'Leche de Tigre Clásica','Concentrado cítrico marino con trozos de pescado, cancha y cebolla',2,19.00,1),(15,'Trío Marino','Degustación de ceviche clásico, causa de langostinos y chicharrón de pescado',2,46.00,1),(16,'Lomo Saltado Tradicional','Lomo fino flameado al wok con cebolla, tomate, papas fritas y arroz blanco',3,42.00,1),(17,'Ají de Gallina','Pechuga deshilachada en cremosa salsa de ají amarillo, pecanas, aceituna y huevo',3,33.00,1),(18,'Seco de Res a la Norteña','Carne de res tierna cocida con culantro y chicha de jora con frejoles y arroz',3,38.00,1),(19,'Carapulcra con Sopa Seca','Clásico dúo chinchero con papa seca, maní, cerdo y tallarines al aderezo',3,36.50,1),(20,'Cau Cau de Mondongo','Guiso tradicional con mondongo, papa en cubos, hierbabuena y cúrcuma',3,31.00,1),(21,'Tacu Tacu con Lomo al Jugo','Frejol y arroz dorados a la sartén acompañados de lomo en su jugo',3,44.00,1),(22,'Pollo a la Brasa 1/4','Cuarto de pollo marinado con papas fritas crocantes, ensalada y cremas',3,24.50,1),(23,'Pollo a la Brasa Entero','Pollo entero al carbón con porción familiar de papas fritas, ensalada y cremas',3,76.00,1),(24,'Bife Angosto a la Parrilla (300g)','Corte jugoso a la parrilla con chimichurri, papas doradas y ensalada',4,54.00,1),(25,'Pechuga de Pollo a la Parrilla','Filete de pollo marinado a las finas hierbas con guarnición de vegetales',4,32.00,1),(26,'Costillar de Cerdo BBQ','Costillas de cerdo glaseadas en salsa barbecue artesanal con papas fritas',4,46.00,1),(27,'Parrilla Personal','Bife angosto, chorizo artesanal, anticucho y papas doradas',4,49.00,1),(28,'Parrilla Familiar para 4','Bife angosto, pollo a la parrilla, costillas, chorizos, papas y ensaladas',4,138.00,1),(29,'Chorizo Parrillero Artesanal (2 und)','Chorizos ahumados a la brasa servidos con pan al ajo y chimichurri',4,21.00,1),(30,'Asado de Tira a la Parrilla','Corte tradicional cocido lentamente a la brasa con yucas sancochadas',4,48.00,1),(31,'Arroz con Mariscos','Arroz sazonado con langostinos, calamares, conchas y salsa criolla',5,39.50,1),(32,'Arroz Chaufa de Pollo','Arroz salteado al wok con pollo, huevo, kion, cebolla china y sillao',5,27.00,1),(33,'Arroz Chaufa de Langostinos','Arroz chaufa al estilo oriental con langostinos salteados y tortilla',5,34.00,1),(34,'Tallarín Saltado de Carne','Fideos espagueti salteados al wok con trozos de res, tomate y cebolla',5,35.00,1),(35,'Tallarines Verdes con Bistec','Pasta en salsa de albahaca, espinaca y queso acompañada de bistec apanado',5,36.00,1),(36,'Fettuccini a la Huancaína con Lomo','Pasta bañada en salsa huancaína cremosa coronada con lomo saltado',5,43.00,1),(37,'Risotto de Champiñones','Arroz arborio cremoso con champiñones frescos, queso parmesano y mantequilla',5,34.50,1),(38,'Chicha Morada Natural (Jarra 1L)','Preparada con maíz morado, piña, manzana, canela y clavo',6,16.00,1),(39,'Chicha Morada (Vaso 400ml)','Vaso frío de chicha morada natural recién servida',6,6.50,1),(40,'Limonada Frozen','Limones frescos licuados con hielo y toque de azúcar',6,10.50,1),(41,'Maracuyá Sour sin Alcohol','Refrescante bebida de maracuyá natural con hielo y jarabe de goma',6,11.00,1),(42,'Inca Kola Original 500ml','Gaseosa personal bien helada',6,6.00,1),(43,'Coca Cola Sin Azúcar 500ml','Gaseosa personal sin azúcar bien helada',6,6.00,1),(44,'Agua Mineral Sin Gas 625ml','Botella de agua mineral natural',6,5.00,1),(45,'Pisco Sour Clásico','Cóctel bandera preparado con pisco quebranta, limón, jarabe y amargo',6,22.00,1),(46,'Suspiro a la Limeña','Manjar blanco artesanal con merengue al oporto y canela espolvoreada',7,15.00,1),(47,'Mazamorra Morada','Postre tradicional de maíz morado con piña, membrillo y guindones',7,12.00,1),(48,'Combinado (Mazamorra + Arroz con Leche)','Clásica mezcla de mazamorra morada y arroz con leche cremoso',7,14.00,1),(49,'Torta de Chocolate Casera','Porción de bizcocho húmedo de chocolate con fudge artesanal',7,16.50,1),(50,'Crema Volteada','Flan casero de leche condensada y vainilla con caramelo suave',7,14.50,1),(51,'Pie de Limón','Base crocante con relleno cítrico de limón y merengue tostado',7,15.50,1),(52,'Porción de Papas Fritas','Papas amarillas cortadas en bastones crocantes',8,11.00,1),(53,'Porción de Arroz Blanco','Arroz graneado recién preparado',8,6.00,1),(54,'Porción de Yuca Sancochada','Yucas suaves con salsa huancaína o criolla',8,9.50,1),(55,'Ensalada Clásica de la Casa','Lechuga, tomate, pepino, palta y aliño de limón y aceite de oliva',8,12.00,1),(56,'Cancha Serrana y Sarza Criolla','Cancha tostada acompañada de cebolla morada con limón y ají',8,7.50,1);
/*!40000 ALTER TABLE `producto` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `repartidor`
--

LOCK TABLES `repartidor` WRITE;
/*!40000 ALTER TABLE `repartidor` DISABLE KEYS */;
INSERT INTO `repartidor` VALUES (1,'Kevin Quispe Mamani','994112233','ABC-123',1),(2,'Brayan Cueva Villegas','994112244','XYZ-789',1),(3,'Luis Alberto Peña Solís','994112255',NULL,1);
/*!40000 ALTER TABLE `repartidor` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `reserva`
--

LOCK TABLES `reserva` WRITE;
/*!40000 ALTER TABLE `reserva` DISABLE KEYS */;
INSERT INTO `reserva` VALUES (1,1,'Sofía Benítez Castro','991234501',5,'2026-12-05 19:30:00',4,'confirmada','Mesa cerca de ventana','2026-12-05 10:00:00'),(2,3,'Área de Logística - Pacífico','991234503',6,'2026-12-05 20:00:00',6,'confirmada','Cena corporativa con factura','2026-12-05 11:15:00'),(3,4,'Camila Espinoza Herrera','991234504',3,'2026-12-04 13:30:00',4,'cumplida','Almuerzo familiar','2026-12-03 17:00:00');
/*!40000 ALTER TABLE `reserva` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `serie_comprobante`
--

LOCK TABLES `serie_comprobante` WRITE;
/*!40000 ALTER TABLE `serie_comprobante` DISABLE KEYS */;
INSERT INTO `serie_comprobante` VALUES (1,'boleta','B001',3,1),(2,'factura','F001',1,1);
/*!40000 ALTER TABLE `serie_comprobante` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `usuario`
--

LOCK TABLES `usuario` WRITE;
/*!40000 ALTER TABLE `usuario` DISABLE KEYS */;
INSERT INTO `usuario` VALUES (1,'admin.sistema','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','ADMIN',8,NULL,NULL,1,'2024-10-15 08:00:00'),(2,'gerente.jorge','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','GERENTE',7,NULL,NULL,1,'2024-11-01 08:00:00'),(3,'cajera.mariana','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','CAJERA',6,NULL,NULL,1,'2025-02-01 08:30:00'),(4,'mesero.carlos','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','MESERO',1,NULL,NULL,1,'2025-03-10 09:00:00'),(5,'mesero.valeria','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','MESERO',2,NULL,NULL,1,'2025-04-15 09:00:00'),(6,'mesero.diego','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','MESERO',3,NULL,NULL,1,'2025-06-01 09:00:00'),(7,'mesero.lucia','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','MESERO',4,NULL,NULL,1,'2025-08-20 09:00:00'),(8,'mesero.sebastian','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','MESERO',5,NULL,NULL,1,'2026-01-12 09:00:00'),(9,'cocina.renzo','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','COCINA',9,NULL,NULL,1,'2025-05-05 08:30:00'),(10,'repartidor.kevin','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','REPARTIDOR',NULL,NULL,1,1,'2026-02-10 10:00:00'),(11,'repartidor.brayan','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','REPARTIDOR',NULL,NULL,2,1,'2026-03-15 10:00:00'),(12,'sofia.benitez','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','CLIENTE',NULL,1,NULL,1,'2026-08-10 12:15:00'),(13,'pacifico.corp','$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5P4j4x9N6Y1u.9E8s3K2mL5nO7pQr','CLIENTE',NULL,3,NULL,1,'2026-09-18 10:20:00');
/*!40000 ALTER TABLE `usuario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `venta`
--

LOCK TABLES `venta` WRITE;
/*!40000 ALTER TABLE `venta` DISABLE KEYS */;
INSERT INTO `venta` (`id_venta`, `fecha_venta`, `tipo_venta`, `estado`, `id_cliente`, `id_empleado`, `id_mesa`, `id_reserva`, `id_caja`, `id_carrito`, `hora_listo`, `monto_items`, `descuento`, `motivo_descuento`, `costo_delivery`, `tasa_igv`, `motivo_cancelacion`) VALUES (1,'2026-12-04 13:15:00','presencial','finalizada',NULL,1,1,NULL,1,NULL,'2026-12-04 13:35:00',100.00,0.00,NULL,0.00,18.00,NULL),(2,'2026-12-04 19:20:00','delivery','finalizada',2,NULL,NULL,NULL,1,NULL,'2026-12-04 19:45:00',76.00,0.00,NULL,7.00,18.00,NULL),(3,'2026-12-05 12:50:00','presencial','finalizada',NULL,2,2,NULL,2,NULL,'2026-12-05 13:12:00',81.00,0.00,NULL,0.00,18.00,NULL),(4,'2026-12-05 13:40:00','presencial','en_proceso',NULL,3,4,NULL,2,NULL,NULL,96.00,0.00,NULL,0.00,18.00,NULL),(5,'2026-12-05 16:05:00','delivery','en_proceso',1,NULL,NULL,NULL,2,NULL,NULL,73.00,5.00,'Cupón cliente frecuente',7.00,18.00,NULL),(6,'2026-12-05 14:20:00','presencial','cancelado',NULL,4,7,NULL,2,NULL,NULL,33.00,0.00,NULL,0.00,18.00,'Cliente cambió de planes antes de despachar');
/*!40000 ALTER TABLE `venta` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-05 18:51:14
