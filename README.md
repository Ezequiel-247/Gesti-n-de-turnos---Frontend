# Gestión de turnos — Frontend

Aplicación web para que peluquerías y locales chicos reciban reservas online,
cobren señas y manejen su agenda desde un panel. Hecha con React 19,
TypeScript y Tailwind CSS; consume la API en Django del
[repositorio del backend](https://github.com/Ezequiel-247/Gesti-n-de-turnos---Backend).

## Demo

**[turnos-demo.onrender.com](https://turnos-demo.onrender.com)**

| Para probar | Cómo |
| --- | --- |
| Reservar como cliente | Entrá a **Reservar turno**; no hace falta cuenta. |
| Panel del negocio | `demo@peluqueria-demo.example.test` / `PeluDemo-2026` |

- Es una peluquería ficticia con tres profesionales y varias semanas de turnos
  cargados, así los reportes y la agenda tienen datos.
- Podés crear, editar y borrar lo que quieras: cada vez que el servidor se
  reinicia, la demo vuelve a su estado original.
- Corre en un plan gratuito: si nadie la usó en un rato, la primera carga
  puede tardar alrededor de un minuto.
- No se envían correos reales.

<!--
Capturas: agregá imágenes en docs/capturas/ y descomentá este bloque.

![Reserva pública](docs/capturas/reserva.png)
![Agenda del panel](docs/capturas/agenda.png)
![Señas por validar](docs/capturas/senas.png)
-->

## Qué se puede hacer

### Para el cliente (sin cuenta)

- **Reserva en pasos:** servicio, profesional (si hay más de uno), día en un
  calendario con los días completos marcados, horario, datos y revisión final.
- **Seña:** según el servicio, sin seña, opcional u obligatoria. El cliente
  puede pagar más que el mínimo y adjuntar el comprobante (PDF, JPG o PNG).
- **Confirmación:** animación de éxito y los pasos siguientes: agendar el turno
  (`.ics`), avisar al negocio por WhatsApp y guardar el enlace de la reserva.
- **Mi reserva:** desde ese enlace el cliente ve su turno, manda o cambia el
  comprobante y cancela si está dentro del plazo del negocio.

### Para el negocio (panel)

- **Hoy:** resumen del día, comprobantes por validar, próximos turnos y lo que
  falta configurar para que puedan reservarle.
- **Agenda:** turnos por día, filtrables por estado y profesional. Desde cada
  turno se marca como atendido, se valida la seña, se reprograma o se cancela.
- **Señas:** comprobantes por validar, señas sin comprobante, validadas y
  rechazadas. El comprobante se abre en un panel lateral para compararlo con el
  turno.
- **Profesionales, servicios y horarios:** alta y edición del equipo, del
  catálogo (precio, duración, seña y quién lo hace) y de las franjas semanales
  con sus descansos, en una línea de tiempo.
- **Turnos manuales y reprogramación**, con los horarios libres a la vista.
- **Reportes:** números del día y exportación de un período a Excel, con el
  precio de cada turno y el total de lo atendido.
- **Notificaciones** de lo que necesita atención y **avisos** cuando una
  acción sale bien.
- **Recorridos guiados** (con [driver.js](https://driverjs.com/)) en cada
  sección y formulario: arrancan solos la primera vez y se repiten con el
  botón **?**.

## Stack

| | |
| --- | --- |
| UI | React 19, TypeScript, Tailwind CSS 4, lucide-react |
| Rutas | React Router 7, con las pantallas del panel cargadas bajo demanda |
| Datos del servidor | TanStack Query 5 |
| Pruebas | Vitest + Testing Library (102 pruebas) |
| Calidad | `tsc` estricto y oxlint |
| Build | Vite |

## Cómo está organizado

```text
src/
├── app/                  # router y cliente de consultas
├── features/
│   ├── home/             # página de inicio
│   ├── public-booking/   # reserva, confirmación, comprobante y cancelación
│   └── panel/            # sesión, agenda, señas, profesionales, servicios,
│                         # horarios, reportes, notificaciones y recorridos
├── layouts/
├── shared/
│   ├── api/              # cliente HTTP, CSRF y errores tipados
│   ├── ui/               # componentes del sistema de diseño
│   ├── format/           # fechas en la zona del negocio e importes
│   └── types/            # tipos del contrato con la API
├── styles/               # tokens de Tailwind y animaciones
└── test/                 # configuración y utilidades de pruebas
```

Cada funcionalidad separa:

- **`model/`:** reglas puras, probadas sin React;
- **`api/`:** llamadas y consultas de TanStack Query;
- **`hooks/`:** estado de la pantalla;
- **`components/` y `pages/`:** presentación.

Algunas decisiones:

- **La API es la fuente de verdad.** El frontend no calcula disponibilidad,
  precios ni estados: muestra lo que devuelve el backend. El contrato está en
  [contrato-api-backend.md](./contrato-api-backend.md).
- **Las escrituras no se reintentan.** Si un envío queda incierto (por ejemplo,
  un error de red al reservar), la pantalla bloquea el reintento para no crear
  un turno duplicado.
- **Los avisos de éxito salen de un solo lugar:** cada escritura del panel
  declara su mensaje y el cliente de consultas lo muestra.
- **Sesión con cookies de Django y CSRF.** No se guardan contraseñas, tokens
  ni códigos de reserva en `localStorage`. Si la sesión vence, el panel vuelve
  al inicio de sesión.
- **Importes como texto decimal.** Nunca se convierten a `number` para hacer
  cuentas con dinero.
- **Accesibilidad:** navegación con teclado, foco atrapado en los paneles
  laterales y respeto de "reducir movimiento".

## Correrlo en tu máquina

Requisitos: Node.js 22.12 o posterior y el
[backend](https://github.com/Ezequiel-247/Gesti-n-de-turnos---Backend)
corriendo en `http://127.0.0.1:8000`.

```powershell
npm install
npm run dev
```

Vite sirve la aplicación en `http://localhost:5173` y reenvía `/api/*` a
Django. Para usar otra dirección del backend, definí `DJANGO_DEV_SERVER`
(por ejemplo, `http://127.0.0.1:8010`).

```powershell
npm test             # pruebas
npm run test:watch   # pruebas en modo observación
npm run typecheck
npm run lint
npm run build
```

## Despliegue

`render.yaml` publica el frontend en Render como sitio estático. La regla
`/api/*` reenvía los pedidos a la API, así el navegador ve un solo origen y la
sesión y el CSRF funcionan sin configurar CORS. Si la API cambia de dirección,
actualizá esa regla.
