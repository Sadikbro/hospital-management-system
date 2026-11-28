# CarePoint Hospital Management System (HMS)

A web app for a hospital: login with roles, patient registration, doctor management,
doctor availability, booking, rescheduling and cancelling appointments, the doctor's
schedule, diagnosis, prescriptions, lab tests and results, and billing with payments.

IUB, CSE, Software Engineering team project (Autumn 2026). Built with the MERN stack:
**MongoDB, Express, React and Node.js**, in a layered MVC design
(routes, controllers, services, Mongoose models).

---

## 1. Run it on your computer (about 5 minutes)

### What you need

- **Node.js 20 or newer**. Check with `node -v` in Terminal. If you do not have it,
  install the LTS version from https://nodejs.org (or `brew install node` on a Mac).
- An internet connection the first time (to download packages).

You do **not** need to install MongoDB. If no database address is set, the server
starts a temporary MongoDB in memory and fills it with demo data every time it starts.
The first start downloads this MongoDB (about 100 MB), so it can take a minute.

### Steps

Open Terminal in this folder (`hms`) and run:

```bash
npm run setup      # installs everything (root, server and client)
npm run dev        # starts the API on port 5050 and the website on port 5173
```

Then open **http://localhost:5173** in your browser.

To stop, press `Ctrl + C` in Terminal.

### Demo accounts

Every account uses the password **`password123`**. The login page also has buttons
that fill these in for you.

| Username    | Role             | What to try                                            |
|-------------|------------------|--------------------------------------------------------|
| `admin`     | Administrator    | Add or edit a doctor, set weekly hours, deactivate      |
| `reception` | Receptionist     | Register a patient, check availability, book, cancel    |
| `patient`   | Patient (Rahim)  | Book, reschedule or cancel, see records and bills       |
| `doctor`    | Doctor (Ayesha)  | Schedule, check in, diagnosis, prescription, lab tests |
| `labtech`   | Lab Technician   | Collect sample, enter result, verify, reject sample     |
| `billing`   | Billing Officer  | Generate a bill, discount, partial and full payment     |

Good demo path: log in as `doctor`, open **My Schedule**, press **Start consultation**
for Rahim Uddin (already checked in), save a diagnosis, then try to prescribe
"Phenoxymethylpenicillin" to see the allergy warning (Rahim is allergic to penicillin).

### Using your own MongoDB (optional)

Data in the in-memory database is lost when the server stops. To keep data, install
MongoDB Community (for example `brew install mongodb-community`), then:

```bash
cp server/.env.example server/.env
# edit server/.env and set:  MONGO_URI=mongodb://127.0.0.1:27017/hms
npm run seed --prefix server   # loads the demo data (deletes old data in that database)
npm run dev
```

---

## 2. Tests, lint and documentation

| Command (from the `hms` folder)            | What it does                                        |
|--------------------------------------------|-----------------------------------------------------|
| `npm test`                                 | Server unit tests (Jest) and client tests (Jest + React Testing Library) |
| `npm run test:coverage --prefix server`    | Server coverage report in `server/coverage/lcov-report/index.html` |
| `npm run test:integration --prefix server` | End-to-end API test: one patient goes through all 12 features on a real (in-memory) MongoDB |
| `npm run lint`                             | ESLint with the Airbnb style guide (server and client) |
| `npm run docs`                             | JSDoc HTML documentation in `server/docs` and `client/docs` |

Tests cover four kinds of case for each important function: **normal**, **boundary**
(for example temperature exactly 30 and 45 °C, the 24-hour edit limit, 5th failed login,
paying exactly the balance), **invalid** (for example 29.9 °C, an empty medicine list,
cancelling a completed visit) and **exceptional** (unknown patient, wrong doctor,
locked account). Test IDs TC-01 to TC-13 from the report are marked in the test names.

---

## 3. Project structure

```text
hms/
  package.json            root scripts (setup, dev, test, lint, docs)
  server/                 Node.js + Express REST API
    src/
      app.js              Express app: middleware, routes, error handler
      server.js           starts the database and the HTTP server
      config/db.js        MongoDB connection (or in-memory MongoDB)
      routes/             URL to controller mapping, with auth and role checks
      middleware/         auth (JWT), requireRole, validate (Joi), errorHandler
      controllers/        read the request, call a service, send JSON
      services/           business rules (one file per feature area)
      models/             Mongoose schemas (13 collections from SRS section 7)
      validators/         Joi request schemas
      utils/              constants (status enums), errors, time helpers
      seed/seed.js        demo data
    tests/                Jest unit tests and one integration test
  client/                 React app (Vite)
    src/
      api/                all Axios calls to the API
      context/            logged-in user
      components/         layout, badges, alerts, dialogs
      pages/              one folder per module: auth, patients, doctors,
                          appointments, clinical, lab, billing, me (patient)
  docs/
    dfd/                  DFD Level 0, Level 1 and Level 2 (PNG + Graphviz source)
    screenshots/          real screenshots of every screen, taken from this app
```

### Features and where they live

| #  | Feature (team member)                         | Server service                 | Client page |
|----|-----------------------------------------------|--------------------------------|-------------|
| 1  | Login and authentication (M1)                 | `auth.service.js`              | `pages/auth/LoginPage.jsx` |
| 2  | Patient registration and profile (M1)         | `patient.service.js`           | `pages/patients/*`, `pages/me/ProfilePage.jsx` |
| 3  | Doctor management (M1)                        | `doctor.service.js`            | `pages/doctors/*` |
| 4  | View doctor availability (M2)                 | `availability.service.js`      | `pages/appointments/FindDoctorPage.jsx` |
| 5  | Book and reschedule appointments (M2)         | `appointment.service.js`       | `FindDoctorPage.jsx`, `AppointmentsPage.jsx` |
| 6  | Cancel and manage appointments (M2)           | `appointment.service.js`       | `AppointmentsPage.jsx` |
| 7  | View appointment schedule (M3)                | `schedule.service.js`          | `pages/clinical/SchedulePage.jsx` |
| 8  | Record patient diagnosis (M3)                 | `diagnosis.service.js`         | `pages/clinical/DiagnosisForm.jsx` |
| 9  | Create prescription (M3)                      | `prescription.service.js`      | `pages/clinical/PrescriptionForm.jsx` |
| 10 | Request lab tests (M4)                        | `lab.service.js`               | `pages/clinical/LabRequestForm.jsx` |
| 11 | Manage lab results (M4)                       | `lab.service.js`               | `pages/lab/LabQueuePage.jsx` |
| 12 | Generate bills and process payments (M4)      | `billing.service.js`           | `pages/billing/*` |

### Business rules implemented

- 5 wrong passwords lock an account for 15 minutes.
- A patient can only see and change their own data (contact details only).
- Possible duplicate patients (same phone, or same name and birth date) are flagged.
- Free slots come from the doctor's weekly hours minus booked slots; past slots are hidden;
  if a day is full the next free date is suggested.
- The same slot cannot be booked twice. Rescheduling must be at least 2 hours before.
- Completed, cancelled and no-show appointments cannot be cancelled.
- Appointment, lab test and bill status changes follow the state diagrams in the SDS.
- A diagnosis needs a checked-in patient and the appointment's own doctor; it completes
  the visit. Vitals are range checked (for example 30 to 45 °C). After 24 hours a
  diagnosis cannot be edited, only amended with a reason.
- Prescriptions are checked against the patient's allergies; prescribing anyway needs
  a reason, which is logged.
- Lab results outside the reference range are flagged; only verified results reach
  the doctor and patient.
- Bills are built from completed visits and lab tests; discounts cannot exceed the
  subtotal; payments cannot exceed the balance; partial payments are supported.
- Every change to a medical record is written to the audit log.

---

## 4. API overview

All routes start with `/api` and, apart from login and register, need the header
`Authorization: Bearer <token>`.

| Method and path                         | Who                     |
|-----------------------------------------|-------------------------|
| `POST /auth/login`, `POST /auth/register` | anyone                 |
| `GET/POST /patients`, `PATCH /patients/:id` | reception, admin (patients: own contact details) |
| `GET/POST /doctors`, `PATCH /doctors/:id`   | admin (list: everyone) |
| `GET /doctors/:id/slots?date=YYYY-MM-DD`    | everyone               |
| `POST /appointments`, `PATCH /appointments/:id/reschedule`, `/cancel` | patient, reception |
| `GET /appointments/schedule`, `PATCH /appointments/:id/status` | doctor |
| `POST /diagnoses`, `PATCH /diagnoses/:id`   | doctor                 |
| `POST /prescriptions`, `PATCH /prescriptions/:id/cancel` | doctor    |
| `POST /lab/requests`                        | doctor                 |
| `PATCH /lab/requests/:id/status`, `PUT .../result`, `PATCH .../verify`, `.../reject` | lab technician |
| `POST /bills`, `PATCH /bills/:id/discount`, `POST /bills/:id/payments` | billing officer |

---

## 5. Troubleshooting

- **`npm: command not found`**: install Node.js (step 1).
- **Port 5050 already in use**: set another `PORT` in `server/.env` and change the
  proxy target in `client/vite.config.js` to the same port. (5000 is avoided on purpose
  because macOS AirPlay Receiver uses it.)
- **"Cannot reach the server"** on the login page: the API is not running; check the
  Terminal window running `npm run dev` for errors.
- **The first start is slow**: the in-memory MongoDB is being downloaded once.
