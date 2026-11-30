# REWIND API

## API REST de catálogo de series y lista personal de visionado

**Rewind** es una API REST desarrollada con Node.js, Express y MongoDB para gestionar un catálogo de series y las listas personales de visionado de sus usuarios.

Permite consultar las series disponibles, registrarse e iniciar sesión, y guardar series en una lista personal indicando si están pendientes, en curso o vistas. La gestión del catálogo está reservada al administrador.

## FUNCIONALIDADES

### Autenticación y usuarios

- Registrar usuarios con nombre, email y contraseña.
- Cifrar las contraseñas mediante `bcrypt` antes de almacenarlas.
- Iniciar sesión con email y contraseña.
- Generar tokens JWT con una duración de 24 horas.
- Mantener el token en una cookie `httpOnly` y permitir enviarlo también mediante `Authorization: Bearer`.
- Consultar los datos del usuario autenticado y cerrar sesión.
- Diferenciar dos roles: `user` y `admin`.
- Permitir que cada usuario consulte, modifique o elimine su propio perfil.
- Reservar al administrador el listado de usuarios y la modificación de roles.

### Catálogo de series

- Consultar todas las series disponibles.
- Consultar una serie por su identificador.
- Crear series.
- Modificar una serie completa o parcialmente.
- Retirar una serie del catálogo mediante borrado lógico (`available: false`).
- Gestionar los géneros y las temporadas de cada serie.

Los cambios en el catálogo están restringidos al administrador. Las series retiradas dejan de aparecer en el listado público, pero no se borran físicamente de MongoDB.

### Lista personal

- Añadir una serie disponible a la lista del usuario autenticado.
- Consultar la lista propia con los datos de las series mediante `populate()`.
- Consultar un elemento concreto de la lista.
- Cambiar su estado entre `pending`, `watching` y `watched`.
- Eliminar una serie de la lista.
- Evitar que un usuario añada dos veces la misma serie.
- Impedir que un usuario modifique o elimine elementos pertenecientes a otra persona. El administrador puede acceder a los elementos de cualquier usuario.

## MODELO DE DATOS

La API utiliza tres colecciones de MongoDB:

| Modelo | Colección | Descripción |
| --- | --- | --- |
| `User` | `users` | Usuarios, credenciales y rol. |
| `Serie` | `series` | Información de las series del catálogo y sus temporadas. |
| `Listitem` | `listitems` | Relación entre un usuario y una serie guardada en su lista, junto con su estado. |

### Relaciones y decisiones de diseño

- **User:** almacena el nombre, el email, la contraseña cifrada y el rol. El email y el nombre de usuario son únicos. La contraseña no se selecciona por defecto y se elimina al convertir el documento a JSON.
- **Serie:** contiene título, géneros, sinopsis, año y disponibilidad. Las temporadas se guardan como un array de subdocumentos embebidos (`seasons`), porque pertenecen a una única serie y normalmente se consultan junto a ella.
- **Listitem:** referencia a `User` y `Serie` mediante `ObjectId`. Ambas entidades existen por sí mismas y pueden estar relacionadas con muchos elementos de lista. Al consultar la lista personal, `populate("serie")` permite obtener también los datos de cada serie.
- Un índice compuesto único sobre `{ user, serie }` impide que una misma serie se repita en la lista de un usuario, aunque sí puede aparecer en las listas de usuarios distintos.

### ¿Por qué MongoDB?

MongoDB encaja con este proyecto porque los datos de una serie contienen una lista natural de temporadas, que se puede guardar como subdocumentos dentro del mismo documento. Además, el modelo `Listitem` permite representar las relaciones entre usuarios y series mediante referencias.

Con una base de datos SQL habría separado, por ejemplo, las temporadas en una tabla propia y habría representado la relación entre usuarios y series mediante claves foráneas en una tabla intermedia. Las consultas que combinan esas entidades necesitarían `JOIN`. En MongoDB se utiliza `populate()` para resolver las referencias cuando hacen falta.

## SEGURIDAD Y AUTORIZACIÓN

### Contraseñas y sesiones

- Las contraseñas se cifran con `bcrypt` y un factor de coste de 10.
- El login compara la contraseña recibida con el hash almacenado.
- JWT firma un token con el identificador, nombre y rol del usuario. Su validez es de 24 horas.
- El token se establece en una cookie `httpOnly`, con `sameSite: "strict"` y `secure` en producción.
- Las rutas protegidas utilizan el middleware `isAuthenticated`, que valida el token y añade la información del usuario a `req.user`.
- También se admite el envío del token en la cabecera `Authorization` con el esquema `Bearer`.

### Roles y propiedad de los recursos

- `user`: puede gestionar su perfil y su propia lista personal.
- `admin`: puede gestionar el catálogo, consultar todos los usuarios y acceder a los recursos de cualquier usuario cuando la ruta lo permite.
- `isAdmin` restringe las operaciones de gestión del catálogo y el listado de usuarios.
- `isSelfOrAdmin` permite acceder al perfil propio o actuar como administrador.
- Para los elementos de una lista, el controlador comprueba la propiedad del elemento antes de consultarlo, modificarlo o eliminarlo.
- El registro público siempre crea usuarios con rol `user`. Un usuario normal no puede asignarse el rol `admin` desde la modificación de su perfil.

## ENDPOINTS

Todas las rutas están bajo el prefijo `/api`.

### Autenticación — `/api/auth`

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `POST` | `/register` | Público | Registra un usuario. Recibe `username`, `email`, `password` y `passwordRepeat`. Devuelve el usuario creado (`201`). |
| `POST` | `/login` | Público | Comprueba las credenciales, establece la cookie y devuelve el token y los datos del usuario (`200`). |
| `POST` | `/logout` | Público | Elimina la cookie de sesión (`200`). |
| `GET` | `/me` | Autenticado | Devuelve los datos del usuario del token (`200`). |

### Series — `/api/serie`

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/` | Público | Devuelve las series disponibles (`200`). |
| `GET` | `/:id` | Público | Devuelve una serie disponible por su ID (`200`). |
| `POST` | `/` | Admin | Crea una serie (`201`). |
| `PUT` | `/:id` | Admin | Sustituye los campos editables de una serie (`200`). |
| `PATCH` | `/:id` | Admin | Modifica parcialmente una serie (`200`). |
| `DELETE` | `/:id` | Admin | Retira una serie del catálogo mediante borrado lógico (`200`). |

Los campos admitidos al crear o modificar una serie son `serieTitle`, `serieGenre`, `serieSinopsis`, `serieYear` y `seasons`. El cliente no puede establecer `available` ni `_id` mediante estas operaciones.

### Lista personal — `/api/listitem`

Todas las rutas requieren autenticación.

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `POST` | `/` | Usuario autenticado | Añade una serie a la lista del usuario (`201`). Recibe `serie` y, opcionalmente, `listStatus`. |
| `GET` | `/` | Usuario autenticado | Devuelve la lista propia, incluyendo los datos de las series (`200`). |
| `GET` | `/:id` | Propietario o admin | Devuelve un elemento de lista (`200`). |
| `PATCH` | `/:id` | Propietario o admin | Cambia el estado del elemento (`200`). |
| `DELETE` | `/:id` | Propietario o admin | Elimina el elemento de la lista (`200`). |

Los estados permitidos son `pending`, `watching` y `watched`. El identificador del usuario al crear un elemento se obtiene del token, no del cuerpo de la petición.

### Usuarios — `/api/user`

Todas las rutas requieren autenticación.

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/` | Admin | Devuelve todos los usuarios (`200`). |
| `GET` | `/:id` | Propietario o admin | Devuelve un usuario (`200`). |
| `PATCH` | `/:id` | Propietario o admin | Modifica nombre, email o contraseña. Solo admin puede cambiar el rol (`200`). |
| `DELETE` | `/:id` | Propietario o admin | Elimina el usuario (`200`). |

### Respuestas de error

El middleware centralizado gestiona los errores y devuelve respuestas JSON. Entre los códigos utilizados están:

- `400`: datos no válidos, validación de Mongoose o identificador incorrecto.
- `401`: falta el token o no es válido; también se utiliza para credenciales incorrectas.
- `403`: el usuario autenticado no tiene permisos.
- `404`: ruta o recurso inexistente.
- `409`: conflicto, por ejemplo email/nombre duplicado o serie ya incluida en la lista.
- `500`: error interno no controlado.

Las validaciones de Mongoose se transforman en respuestas `400`; los errores de clave duplicada de MongoDB se responden con `409`. Las rutas inexistentes pasan por el middleware `notFound`.

## ESTRUCTURA DEL PROYECTO

```text
rewind-api/
├── database/
│   └── scripts/
│       └── 01-seed.js                   # Datos iniciales para MongoDB
├── src/
│   ├── config/
│   │   ├── constants.js                 # Constantes de configuración
│   │   ├── db.js                        # Conexión con MongoDB
│   │   └── env.js                       # Lectura y validación del entorno
│   ├── controllers/
│   │   ├── auth/
│   │   │   └── auth.api.controller.js   # Registro, login, logout y sesión
│   │   ├── listitem/
│   │   │   └── listitem.api.controller.js # Operaciones de la lista personal
│   │   ├── serie/
│   │   │   └── serie.api.controller.js  # Operaciones del catálogo
│   │   └── user/
│   │       └── user.api.controller.js   # Operaciones de usuarios
│   ├── middlewares/
│   │   ├── auth.middleware.js           # JWT, autenticación y permisos
│   │   └── error.middleware.js          # 404 y gestión central de errores
│   ├── models/
│   │   ├── listitem.model.js            # Esquema de elemento de lista
│   │   ├── serie.model.js               # Esquema de serie y temporadas
│   │   └── user.model.js                # Esquema de usuario
│   ├── repositories/
│   │   ├── listitem.repositoy.js        # Consultas de elementos de lista
│   │   ├── serie.repository.js          # Consultas de series
│   │   └── user.repository.js           # Consultas de usuarios
│   ├── routers/
│   │   ├── api/
│   │   │   ├── api.router.js            # Agrupa las rutas de la API
│   │   │   ├── auth.router.js           # Rutas de autenticación
│   │   │   ├── listitem.router.js       # Rutas de lista personal
│   │   │   ├── serie.router.js          # Rutas de catálogo
│   │   │   └── user.router.js           # Rutas de usuarios
│   │   └── router.js                    # Prefijo general /api
│   ├── utils/
│   │   └── HttpError.js                 # Error con código HTTP asociado
│   └── index.js                         # Configura Express e inicia el servidor
├── tests/                               # Tests unitarios con Jest
├── .env.example                         # Plantilla de variables de entorno
├── Dockerfile
├── docker-compose.yml
├── package.json
├── postman/
│   └── Rewind_API.postman_collection.json  # Colección de peticiones para probar la API
└── README.md
```

### Responsabilidad de cada capa

- **Routers:** definen los endpoints y aplican los middlewares de autenticación y autorización.
- **Controllers:** reciben `req` y `res`, validan las operaciones propias del caso de uso y coordinan las llamadas a los repositorios.
- **Repositories:** encapsulan las consultas y operaciones de persistencia con Mongoose.
- **Models:** definen los esquemas, tipos, validaciones, valores por defecto, relaciones e índices de MongoDB.
- **Middlewares:** verifican la identidad y los permisos, y centralizan las respuestas de error.
- **Config:** valida las variables de entorno y establece la conexión con la base de datos.
- **Utils:** contiene utilidades compartidas, como `HttpError`.

## INSTALACIÓN Y EJECUCIÓN

### Requisitos previos

- Node.js `>= 22.18`.
- npm.
- Docker y Docker Compose (para levantar la API y MongoDB conjuntamente), o una instancia MongoDB compatible.

### Configuración

1. Clona el repositorio y entra en la carpeta:

   ```bash
   git clone https://github.com/adribai/rewind-api.git
   cd rewind-api
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Crea tu archivo `.env` a partir de la plantilla:

   ```bash
   cp .env.example .env
   ```

4. Completa las variables de entorno:

   | Variable | Descripción |
   | --- | --- |
   | `APP_HOST` | Nombre del contenedor de la API al usar Docker Compose. |
   | `APP_PORT` | Puerto publicado para la API (por defecto, `3000`). |
   | `FRONTEND_URL` | Origen permitido por CORS. |
   | `MONGO_HOST` | Nombre del host o contenedor MongoDB. |
   | `MONGO_PORT` | Puerto publicado de MongoDB en el host. |
   | `MONGO_USER` | Usuario administrador de MongoDB. |
   | `MONGO_PASSWORD` | Contraseña de MongoDB. |
   | `MONGO_DB` | Nombre de la base de datos. |
   | `MONGO_AUTH_SOURCE` | Base de datos de autenticación (por defecto, `admin`). |
   | `JWT_SECRET` | Secreto largo y aleatorio para firmar los JWT. |

   No subas el archivo `.env` al repositorio. Usa `.env.example` como plantilla y establece un `JWT_SECRET` propio y seguro.

### Arrancar con Docker Compose

Con las variables configuradas en `.env`, ejecuta:

```bash
docker compose up --build
```

Docker Compose inicia MongoDB y espera a que supere su comprobación de salud antes de iniciar la API. El script `database/scripts/01-seed.js` carga datos de ejemplo cuando MongoDB inicializa por primera vez un volumen vacío.

La API queda disponible en:

```text
http://localhost:3000/api
```

Si cambias `APP_PORT`, utiliza ese puerto en la URL.

Para detener los contenedores:

```bash
docker compose down
```

Para eliminar también el volumen de datos de MongoDB (esto borra la base de datos local y permite que se ejecute de nuevo el seed):

```bash
docker compose down -v
```

### Arrancar sin Docker

Si ya tienes MongoDB en funcionamiento y has configurado las variables de conexión en `.env`, puedes iniciar la API en modo desarrollo:

```bash
npm run dev
```

O en modo normal:

```bash
npm start
```

## DATOS DE PRUEBA

El seed crea usuarios y series de ejemplo. Las cuentas iniciales son:

| Usuario | Email | Rol | Contraseña |
| --- | --- | --- | --- |
| admin | `admin@rewind.dev` | `admin` | `supersecreta` |
| ana | `ana@ejemplo.com` | `user` | `supersecreta` |
| bea | `bea@ejemplo.com` | `user` | `supersecreta` |
| carlos | `carlos@ejemplo.com` | `user` | `supersecreta` |

Estas credenciales son únicamente para desarrollo y pruebas locales. No deben utilizarse en un despliegue real.

## COLECCIÓN POSTMAN

El proyecto incluye una colección de Postman exportada en formato JSON para probar manualmente los endpoints de la API. Está organizada por recursos:

- **Auth:** registro, inicio y cierre de sesión, y consulta del usuario autenticado.
- **User:** consulta, modificación y eliminación de usuarios.
- **Serie:** consulta, creación, modificación y retirada de series del catálogo.
- **Listitem:** creación, consulta, modificación de estado y eliminación de elementos de las listas personales.

La colección se encuentra en:

```text
postman/Rewind_API.postman_collection.json
```

Para utilizarla, importa ese archivo desde Postman (**Import → File**). Configura la URL base de la API (`http://localhost:3000/api`) y realiza primero el login para obtener un JWT. Las peticiones protegidas deben enviar el token mediante `Authorization: Bearer Token` (o utilizar la cookie de sesión que establece el login, según la configuración de la petición).

Para comprobar los permisos, prueba las operaciones administrativas con una cuenta `admin` y las operaciones personales con una cuenta `user`.

La colección es una herramienta de desarrollo y comprobación manual; no forma parte de los endpoints ni de las funcionalidades que ofrece la API a sus clientes.

## TESTS DE DESARROLLO

Los tests están escritos con Jest y utilizan módulos ES. Son herramientas internas de desarrollo y verificación: no forman parte de las funcionalidades que ofrece la API ni se exponen mediante endpoints. Sirven para comprobar el comportamiento del backend durante el desarrollo.

Los repositorios se simulan en los tests de controladores para probar el comportamiento sin conectarse a MongoDB.

Los casos incluidos cubren:

- Middleware de autenticación: ausencia de token, validación de JWT y construcción de `req.user`.
- Middleware de autorización: bloqueo de acceso a recursos de otro usuario.
- Middleware de errores: transformación de errores de validación de Mongoose y claves duplicadas.
- Login: comparación de contraseña, generación del JWT y configuración de cookie `httpOnly`.
- Lista personal: prevención de series duplicadas.
- Catálogo: filtrado de campos que el cliente no puede establecer.
- Usuarios: impedir que un usuario normal cambie su rol.
- Modelo `User`: exclusión de la contraseña y de `__v` al serializar.

Para ejecutar la suite desde la raíz del proyecto:

```bash
node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand
```

> Nota: en el `package.json` actual no hay definido un script `test`. El comando anterior ejecuta Jest directamente. Si se quiere simplificar su ejecución durante el desarrollo, se puede añadir `"test": "node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand"` a `scripts` para poder utilizar `npm test`.

## RETOS Y SOLUCIONES

- **Separar autenticación y autorización:** se han creado middlewares independientes para validar el JWT, comprobar el rol de administrador y verificar la propiedad del recurso.
- **Evitar exponer contraseñas:** el campo `userPassword` no se selecciona por defecto y el método `toJSON` lo excluye de las respuestas.
- **Proteger los datos enviados por el cliente:** el usuario asociado a un elemento de lista se obtiene del token y el controlador del catálogo solo acepta una lista explícita de campos editables.
- **Modelar las relaciones:** las temporadas se embeben en la serie, mientras que usuario y serie se referencian desde `Listitem`.
- **Evitar duplicados en las listas:** se comprueba previamente si la serie ya está añadida y se refuerza la regla con un índice único compuesto en MongoDB.
- **Retirar sin romper referencias:** las series se eliminan del catálogo mediante borrado lógico para conservar la información que ya aparece en listas personales.

## MEJORAS FUTURAS

- Añadir filtrado por género y año al catálogo mediante query params.
- Incorporar paginación y ordenación en los listados.
- Incorporar en futuras implementaciones la documentación interactiva de los endpoints mediante Swagger / OpenAPI.
- Ampliar las pruebas unitarias de autorización y validación, y añadir pruebas de integración con una base de datos de test.
- Añadir límites de intentos de login y otras medidas de protección frente a ataques de fuerza bruta.
- Mejorar la gestión de sesiones y la estrategia de revocación de tokens.
- Añadir operaciones para gestionar temporadas de forma más específica.

## ALCANCE ACTUAL

La entrega es una API backend. No incluye una interfaz web o aplicación cliente. Tampoco incorpora actualmente filtrado, paginación, ordenación de resultados ni documentación Swagger / OpenAPI; esta última queda planteada como una posible mejora para futuras implementaciones. Los tests incluidos son exclusivamente herramientas de desarrollo y verificación.

---

Repositorio: [github.com/adribai/rewind-api](https://github.com/adribai/rewind-api)
