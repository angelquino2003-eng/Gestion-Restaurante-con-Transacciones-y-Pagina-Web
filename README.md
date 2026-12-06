# Sistema de Gestión de Restaurante (`restaurante_ventas_v2`)

API REST para la gestión operativa de un restaurante: autenticación JWT con control de acceso por roles (RBAC), tablero de cocina en tiempo real, entregas, ventas, caja, incidentes y reportes basados en vistas SQL.

---

## Stack Tecnológico

* **Backend:** Java 21 · Spring Boot · Spring Security (JWT) · Spring Data JPA
* **Base de Datos:** MySQL 8+ (`restaurante_ventas_v2`)
* **Control de Versiones:** Git & GitHub

---

## Prerrequisitos

Antes de empezar, asegúrate de tener instalado en tu computadora:

1. **Java JDK 21** (`java -version`)
2. **MySQL Server 8+** y **MySQL Workbench** (o cliente SQL de tu preferencia)
3. **Git** (`git --version`)
4. **VS Code** (con el *Extension Pack for Java* y *Spring Boot Extension Pack*) o **IntelliJ IDEA**

---

## Instalación desde Cero (Paso a Paso)

### 1. Clonar el repositorio y crear tu rama de trabajo

```bash
git clone <URL_DEL_REPOSITORIO>
cd <NOMBRE_CARPETA_REPO>
```

> **Importante:** No trabajes directamente sobre `main`. Crea tu propia rama antes de modificar archivos:
> ```bash
> git checkout -b frontend/nombre-funcionalidad
> ```
> *(Si ya tenías el repositorio clonado, actualiza primero con `git checkout main && git pull origin main`).*

---

### 2. Crear la base de datos en MySQL

1. Abre **MySQL Workbench** y conéctate a tu servidor local (`localhost:3306`).
2. Ejecuta los scripts ubicados en la carpeta de base de datos (`database/`) **en estricto orden numérico** (`01`, `02`, `03`, `04`...):
   * Creación de esquema y tablas (`restaurante_ventas_v2`)
   * Datos iniciales / catálogo y usuarios de prueba
   * Triggers / procedimientos (si aplica)
   * Vistas (`v_pedidos_cocina`, `v_pedidos_listos`, `v_resumen_caja`, `v_ventas_diarias`, `v_mesas_libres`, `v_incidentes_abiertos`)
3. Verifica que el esquema `restaurante_ventas_v2` aparezca creado con sus tablas y vistas sin errores.

---

### 3. Configurar credenciales locales

El proyecto separa las credenciales sensibles en `application-local.properties` (ignorado por Git para no subir contraseñas al repositorio).

1. Ve a la carpeta `backend/src/main/resources/`.
2. **Duplica** el archivo `application-local.properties.example` y renombra la copia exactamente como:
   ```text
   application-local.properties
   ```
   *(No borres ni edites el archivo `.example`).*
3. Abre tu nuevo `application-local.properties` y cambia **únicamente** tu usuario y contraseña de MySQL:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/restaurante_ventas_v2?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=America/Lima
   spring.datasource.username=root
   spring.datasource.password=TU_CONTRASENA_MYSQL
   spring.jpa.show-sql=true

   # Déjala tal cual para desarrollo local
   app.jwt.secret=ClaveDeEjemploParaDesarrolloLocalCambiarEnProduccion1234567890AB
   ```

---

### 4. Levantar el Backend

Desde **VS Code**:
* Abre la carpeta `backend`, busca la clase principal `*Application.java` y haz clic en **Run** (o desde el panel **Spring Boot Dashboard**).

Desde la **terminal** (dentro de la carpeta `backend/`):
```bash
# Windows (PowerShell / CMD)
.\mvnw.cmd spring-boot:run

# Mac / Linux
./mvnw spring-boot:run
```
*(Si tu proyecto requiere activar el perfil manualmente, añade `-Dspring-boot.run.profiles=local`).*

Si todo salió bien, verás en consola:
```text
Started BackendApplication in X.XXX seconds
```
El servidor quedará escuchando en **`http://localhost:8080`**.

---

### 5. Verificar que CORS y el servidor responden

Con el backend encendido, ejecuta en una nueva terminal:

```bash
curl -i -X OPTIONS http://localhost:8080/api/operacion/cocina -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: PATCH"
```

Debe responder `HTTP/1.1 200` con la cabecera `Access-Control-Allow-Origin: http://localhost:5173`.

---

## Guía Rápida para el Equipo de Frontend

### Configuración de conexión
* **URL Base:** `http://localhost:8080`
* **CORS:** Ya habilitado para cualquier puerto en `http://localhost:*` y `http://127.0.0.1:*` (React `3000`, Vite `5173`, Angular `4200`, Live Server `5500`). Soporta `GET`, `POST`, `PUT`, `PATCH`, `DELETE` y `OPTIONS`.

### Autenticación (JWT)
1. Envía las credenciales a **`POST /api/auth/login`**.
2. Guarda el token devuelto y el rol del usuario en el cliente.
3. En **todas** las peticiones protegidas, incluye la cabecera:
   ```http
   Authorization: Bearer <TU_TOKEN_JWT>
   ```
> Las contraseñas de los usuarios de prueba para cada rol (`ADMIN`, `GERENTE`, `COCINA`, `MESERO`, `CAJERA`, `REPARTIDOR`) se comparten por el canal privado del equipo y no se suben a GitHub.

### Principales rutas disponibles

| Módulo | Ruta base | Uso principal |
| :--- | :--- | :--- |
| Autenticación | `/api/auth/login` | Inicio de sesión y obtención de JWT |
| Cocina | `/api/operacion/cocina` | Tablero de pedidos pendientes / en proceso y cambio de estado (`PATCH`) |
| Meseros | `/api/operacion/pedidos-listos` | Consulta y entrega de pedidos listos |
| Reportes | `/api/reportes/...` | Resúmenes de caja, ventas diarias e indicadores |

*(Pide la colección de Postman exportada del equipo para ver los cuerpos JSON exactos de cada endpoint).*

---

## Flujo de Trabajo en Git

Para evitar conflictos entre backend y frontend:

1. **Una rama por tarea o módulo:**
   * Frontend: `frontend/login`, `frontend/cocina`, `frontend/caja`
   * Backend: `backend/caja-incidentes`, `backend/swagger`
2. **Antes de empezar cada día**, sincroniza con `main`:
   ```bash
   git pull origin main
   ```
3. **Nunca subas credenciales:** Verifica en `git status` que `application-local.properties` **no** aparezca en la lista de cambios antes de hacer commit.
4. **Pull Requests:** Al terminar tu módulo, sube tu rama (`git push origin tu-rama`) y abre un Pull Request hacia `main`.

---

## Solución de Problemas Frecuentes

| Problema | Causa probable | Solución |
| :--- | :--- | :--- |
| `Access denied for user 'root'@'localhost'` | Contraseña incorrecta o faltó crear `application-local.properties` | Revisa que el archivo se llame exactamente `application-local.properties` (sin `.example`) y tenga tu clave real de MySQL. |
| `Public Key Retrieval is not allowed` | Configuración por defecto de MySQL 8 con `useSSL=false` | Asegúrate de incluir `allowPublicKeyRetrieval=true` en `spring.datasource.url`. |
| `Unknown database 'restaurante_ventas_v2'` | No se ejecutaron los scripts SQL | Corre los scripts de la carpeta `database/` en MySQL Workbench. |
| `Port 8080 was already in use` | Ya hay otra instancia de Spring Boot abierta | Detén la terminal anterior o cierra el proceso en el puerto `8080`. |
| `401 Unauthorized` usando un token de otro compañero | Cada PC firma sus tokens con su propia clave local | Haz `POST /api/auth/login` contra tu propio `localhost:8080` para generar un token válido en tu máquina. |
