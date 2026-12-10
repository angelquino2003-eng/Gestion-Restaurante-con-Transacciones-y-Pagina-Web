# 🍽️ La Caleta del Sabor — Sistema de Gestión de Restaurante y Pedidos Web

Sistema integral para la gestión operativa, transaccional y comercial de un restaurante, compuesto por una **tienda web pública** (carta digital, historia y pedidos online) y **paneles operativos por rol** sincronizados en tiempo real (Salón/Meseros, Cocina KDS, Caja POS, Delivery y Gerencia).

---

## 🛠️ Stack Tecnológico

* **Backend:** Java 21, Spring Boot 3, Spring Security (JWT + BCrypt), Spring Data JPA / Hibernate, Maven.
* **Frontend:** Astro, React 18, TypeScript, CSS modular.
* **Base de Datos:** MySQL 8.0 (`restaurante_ventas_v2`).

---

## 📂 Estructura del Proyecto

```text
Gestion-Restaurante-con-Transacciones-y-Pagina-Web/
├── backend/                  # API REST en Spring Boot (Puerto 8080)
│   ├── src/main/java/jar/    # Controladores, Servicios, Entidades, DTOs y Seguridad JWT
│   ├── src/main/resources/   # application.properties (conexión BD y puerto)
│   └── pom.xml               # Dependencias Maven
├── frontend/                 # Aplicación Web Astro + React (Puerto 4321)
│   ├── public/platos/        # Imágenes locales de los platos
│   ├── src/components/       # Paneles operativos (Mesero, Cocina, Caja, Delivery, Gerente)
│   ├── src/pages/            # Rutas públicas (/, /historia, /login) y paneles (/panel/*)
│   ├── src/services/api.ts   # Cliente HTTP con inyección automática de token JWT
│   └── package.json          # Dependencias Node.js
└── README.md
```

---

## 📋 Requisitos Previos

Antes de iniciar, asegúrate de tener instalado en el equipo:

1. **Java JDK 21** (verificar con `java -version`).
2. **Maven 3.9+** o el wrapper `./mvnw` incluido en `backend/`.
3. **Node.js 18+** y **npm** (verificar con `node -v` y `npm -v`).
4. **MySQL Server 8.0+** (o XAMPP / MySQL Workbench).

---

## 🚀 Instalación y Ejecución Paso a Paso

### Paso 1: Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd Gestion-Restaurante-con-Transacciones-y-Pagina-Web
```

---

### Paso 2: Configurar la Base de Datos (MySQL)

1. Inicia el servicio de **MySQL** y abre tu cliente SQL (MySQL Workbench, DBeaver o consola).
2. Crea la base de datos e importa los scripts `.sql` incluidos en el repositorio (estructura de tablas y datos iniciales):

```sql
CREATE DATABASE IF NOT EXISTS restaurante_ventas_v2
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE restaurante_ventas_v2;
```

3. *(Opcional — Verificación de soporte para unión de mesas)* Si el script `.sql` importado aún no incluye la columna de mesas agrupadas, ejecuta:

```sql
ALTER TABLE mesa
ADD COLUMN IF NOT EXISTS id_mesa_principal INT NULL,
ADD CONSTRAINT fk_mesa_principal
  FOREIGN KEY (id_mesa_principal) REFERENCES mesa(id_mesa)
  ON DELETE SET NULL;
```

4. Revisa las credenciales de conexión en **`backend/src/main/resources/application.properties`** y ajústalas si tu usuario/clave de MySQL es distinto:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/restaurante_ventas_v2?useSSL=false&serverTimezone=America/Lima&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=TU_PASSWORD_MYSQL
server.port=8080
```

---

### Paso 3: Levantar el Backend (Spring Boot)

Abre una terminal en la carpeta `backend` y ejecuta:

```bash
cd backend
./mvnw spring-boot:run
```

*(En Windows PowerShell/CMD también puedes usar `mvnw.cmd spring-boot:run` o ejecutar `BackendApplication.java` desde VS Code / IntelliJ).*

> **Verificación:** Cuando veas en consola `Started BackendApplication in ... seconds`, la API estará activa en **`http://localhost:8080`**.

---

### Paso 4: Levantar el Frontend (Astro + React)

Abre una **segunda terminal** en la carpeta `frontend` y ejecuta:

```bash
cd frontend
npm install
npm run dev
```

> **Verificación:** Abre en el navegador **`http://localhost:4321`**.

---

## 🔐 Acceso al Sistema y Roles (RBAC)

El sistema controla el acceso mediante **JWT** y redirige automáticamente a cada usuario según su rol al iniciar sesión en **`http://localhost:4321/login`**:

| Rol | Ruta Asignada | Funciones Principales |
| :--- | :--- | :--- |
| **`ADMIN` / `GERENTE`** | `/panel/gerente` | Gestión de carta y combos, KPIs de ventas, resolución de incidentes, auditoría (bitácora) y arqueos de caja. |
| **`CAJERA`** | `/panel/caja` | Apertura y cierre de turno, cobro en salón (cálculo de vuelto), validación de pagos web (Yape/Plin) y emisión de Boleta/Factura térmica (80 mm). |
| **`MESERO`** | `/panel/mesero` | Mapa de mesas en tiempo real, unión de mesas, toma de comandas, recepción de alertas de platos listos y reporte de incidentes. |
| **`COCINA`** | `/panel/cocina` | Pantalla KDS: gestión de cola de pedidos (`pendiente` $\rightarrow$ `en_proceso` $\rightarrow$ `listo`) y reporte de mermas. |
| **`REPARTIDOR`** | `/panel/delivery` | Visualización de pedidos listos validados por Caja, toma de ruta, contacto WhatsApp/Mapa y confirmación de entrega. |
| **`CLIENTE`** | `/` (Tienda Web) | Registro propio en `/login` (*"Crea una cuenta"*), pedidos en salón o delivery prepago y consulta de carta. |

*(Consulta la tabla `usuario` de la base de datos `restaurante_ventas_v2` para ver los `username` precargados, o registra un nuevo cliente directamente desde `/login`).*

---

## 🧪 Guía Rápida de Demostración (Flujo Completo)

Para probar el ciclo transaccional de extremo a extremo (se recomienda usar una ventana normal y otra en **modo incógnito** para simular distintos roles):

1. **Apertura de Caja (`CAJERA`):** Ingresa a `/panel/caja` y abre turno con monto inicial (ej. `S/ 100.00`).
2. **Pedido en Salón (`MESERO`):** En `/panel/mesero`, selecciona una mesa libre (o une dos mesas), agrega platos de la carta y pulsa **Enviar a Cocina**.
3. **Preparación (`COCINA`):** En `/panel/cocina`, pasa la orden a **Preparar** y luego a **Marcar Listo**.
4. **Entrega y Cobro (`MESERO` $\rightarrow$ `CAJERA`):** En `/panel/mesero`, confirma la entrega en mesa. Luego en `/panel/caja`, cobra la orden y emite su **Boleta o Factura**.
5. **Delivery Prepago (`CLIENTE` $\rightarrow$ `COCINA` $\rightarrow$ `CAJERA` $\rightarrow$ `REPARTIDOR`):**
   * Crea una cuenta en `/login`, arma un pedido **Delivery** en `/` y registra un pago digital.
   * Cocina lo marca como **Listo**; Caja confirma el abono web en la alerta superior; el Repartidor toma el pedido en `/panel/delivery` y confirma la entrega.
6. **Auditoría y Cierre (`GERENTE` $\rightarrow$ `CAJERA`):** Revisa los KPIs y la bitácora en `/panel/gerente` y finalmente cierra el turno en `/panel/caja`.

---

## ⚠️ Solución de Problemas Frecuentes

* **Error de conexión a MySQL (`Communications link failure`):** Verifica que el servicio MySQL esté iniciado en el puerto `3306` y que el usuario/contraseña en `application.properties` coincidan con tu instalación local.
* **Puerto `8080` o `4321` ocupado:** Cierra procesos previos de Java o Node antes de iniciar (`netstat -ano | findstr :8080` en Windows o `lsof -i :8080` en Linux/macOS).
* **El frontend no carga platos o combos:** Confirma que el backend esté corriendo en `http://localhost:8080` antes de recargar `http://localhost:4321`.