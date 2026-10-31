# Jaya Engineering College — Overall Super Admin
## Tri-Database Central Integration: Institutional ERP, QP Gen MongoDB & CCR Course Coverage

This executive portal unifies the college's three core academic data engines into a single, high-performance executive Super Admin Central Command.

---

### Architecture & Integrated Databases

#### Section 1: Institutional ERP Database (First Section)
- **Engine**: Live Google Form Responses Sheet Sync & Institutional ERP State Engine
- **Active Data Source**: `https://docs.google.com/spreadsheets/d/1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ/edit?usp=sharing`
- **Coverage**:
  - **All 21 UG & PG Departments**: CSE, AIML, IT, ECE, EEE, MECH, CIVIL, AERO, CCE, CSBS, EIE, ROBOTICS, TEXTILE, MCA, MBA, ME programs.
  - **Full Student Roster**: 524+ registered students with roll numbers, contact details, parent numbers, and addresses.
  - **Academic Classes & Sections**: Years I, II, III, IV across all sections with appointed Class Coordinators (CC).
  - **Faculty & Leadership Accounts**: Principal, HODs, Class Coordinators, Teaching Faculty.
  - **Attendance Engine**: Roll call session records, presence percentages, and sync history.
  - **Live Force Re-Sync**: Real-time pull from the Google Sheet with one click.

#### Section 2: Question Paper Generator Database (Second Section)
- **Engine**: MongoDB Atlas Replica Set Cluster (`atlas-gorarn-shard-0`)
- **Database**: `question_paper_generator`
- **Hosts**:
  - `ac-q4rhjzk-shard-00-00.akfuksj.mongodb.net:27017`
  - `ac-q4rhjzk-shard-00-01.akfuksj.mongodb.net:27017`
  - `ac-q4rhjzk-shard-00-02.akfuksj.mongodb.net:27017`
- **Credentials & Connection**: SSL enabled, ReplicaSet, Auth Source `admin`.
- **Collections**:
  - `questions` (32,641 questions): Full-text searchable, filtered by Unit (I-V), Part (A, B, C), Marks (2, 13, 15, 16), Bloom's Taxonomy (K1-K6), and Course Outcome (CO1-CO5).
  - `subjects` (140 academic subjects): Codes, names, regulations, semesters, uploaded QB Word documents.
  - `users` (31 accounts): System administrators, faculty uploaders.
  - `otps`: System OTP cache.
- **Anna University Exam Blueprint Generator**:
  - Generates Model Exam (100 Marks, 3 Hours) and CAT (50 Marks, 90 Mins) papers randomly sampling from live MongoDB questions with Either/Or choices in Part B and Part C.
  - Instant Print / PDF export formatted to official college standards.

#### Section 3: CCR Course Coverage Register & Timetable (Third Section — CCMS)
- **Engine**: MongoDB Atlas Replica Set Cluster (`atlas-o5wk9u-shard-0`)
- **Database**: `ccms`
- **Port**: 3000
- **Hosts**:
  - `ac-inhqxdf-shard-00-00.b6dmes8.mongodb.net:27017`
  - `ac-inhqxdf-shard-00-01.b6dmes8.mongodb.net:27017`
  - `ac-inhqxdf-shard-00-02.b6dmes8.mongodb.net:27017`
- **Credentials & Connection**: SSL enabled, ReplicaSet `atlas-o5wk9u-shard-0`, Auth Source `admin`.
- **Collections & Features**:
  - `TimetableSlot` (103 scheduled slots): Master period-by-period class matrix (Monday to Friday, Periods 1 to 6) covering 3rd Year CSE-A and 1st Year Sections A to G.
  - `ProgressLog`: Weekly syllabus completion submissions with hours planned vs handled, date windows, covered topics text, and cumulative percentage velocity.
  - `SyllabusNode` (35 curriculum topic nodes): Topic catalog classified by Subject Code and Unit (Units I to V).
  - `User` (41 registered faculty): Teaching staff, Class Coordinators (CC), and Heads of Department (HOD) with department affiliations and teaching workload.

#### Section 4: Tri-System Central Intelligence
- Correlates ERP academic classes, CCR Timetable & Course Coverage progress, and MongoDB Question Banks.
- Audits syllabus velocity and examination readiness across all 21 academic departments.

---

### Environment Configuration (.env)

```env
PORT=5050
NODE_ENV=development

# 1. MongoDB Atlas Credentials for Question Paper Generator (QP Gen)
MONGODB_URI=mongodb://jayaengineering123:<PASSWORD>@ac-q4rhjzk-shard-00-00.akfuksj.mongodb.net:27017,ac-q4rhjzk-shard-00-01.akfuksj.mongodb.net:27017,ac-q4rhjzk-shard-00-02.akfuksj.mongodb.net:27017/?ssl=true&replicaSet=atlas-gorarn-shard-0&authSource=admin&retryWrites=true&w=majority
MONGODB_DB_NAME=question_paper_generator

# 2. Institutional ERP Database & Live Google Sheet Sync
ERP_GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/1v0nN7ruCRVO3YSoFccoic4BE-9APcc5a2_rU3RiPEtQ/edit?usp=sharing
ERP_DEFAULT_INSTITUTION="Jaya Engineering College"

# 3. CCR / CCMS — Course Coverage & Class Coordinator Review Database
CCR_PORT=3000
JWT_SECRET=super_secret_ccms_key_12345
JWT_REFRESH_SECRET=super_secret_ccms_refresh_key_12345
CCR_DATABASE_URL=mongodb://hariprasathd26112006_db_user:<PASSWORD>@ac-inhqxdf-shard-00-00.b6dmes8.mongodb.net:27017,ac-inhqxdf-shard-00-01.b6dmes8.mongodb.net:27017,ac-inhqxdf-shard-00-02.b6dmes8.mongodb.net:27017/ccms?replicaSet=atlas-o5wk9u-shard-0&ssl=true&authSource=admin
DATABASE_URL=mongodb://hariprasathd26112006_db_user:<PASSWORD>@ac-inhqxdf-shard-00-00.b6dmes8.mongodb.net:27017,ac-inhqxdf-shard-00-01.b6dmes8.mongodb.net:27017,ac-inhqxdf-shard-00-02.b6dmes8.mongodb.net:27017/ccms?replicaSet=atlas-o5wk9u-shard-0&ssl=true&authSource=admin
CCR_DB_NAME=ccms
```

---

### Running the Application

From the root workspace (`c:\Users\karthick\Desktop\erp2`):
```bash
npm run dev
# or
npm start
```

Or from inside `overall admin`:
```bash
cd "overall admin"
npm start
```

Open your browser to:
**`http://localhost:5050`**
