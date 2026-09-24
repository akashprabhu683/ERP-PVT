# Campus ERP: Faculty Attendance Mobile Application — System Architecture

A comprehensive architectural blueprint of the **Faculty Attendance Mobile Module**, detailing the mobile presentation client, offline persistence layer, network transport, Supabase (PostgreSQL) backend, and the Dual-Mode Over-The-Air (OTA) update pipeline.

---

## 1. End-to-End System Architecture Diagram

```mermaid
flowchart TB
    %% ==========================================
    %% CLIENT LAYER
    %% ==========================================
    subgraph ClientLayer ["📱 CLIENT LAYER: REACT NATIVE / EXPO MOBILE APP"]
        subgraph Nav ["Root Navigation: 4 Bottom Tabs"]
            T1["🏠 Home Screen\n• Dynamic Greeting & Date\n• 'Take Attendance' Hero Button\n• Today's Activity Feed (Live Status)"]
            T2["📋 Attendance Screen\n(Visual 3-Step Card Drilldown)"]
            T3["📜 History Screen\n• Chronological Session Logs\n• Year Filter (1st to 4th)\n• Full Roster Inspector Modal\n• CSV Export Trigger"]
            T4["👤 Profile Screen\n• Faculty Profile & Identity\n• Supabase Sync Status & 'Sync Now'\n• Dual-Mode OTA Test Triggers\n• Database Reset & Logout"]
        end

        subgraph AttendanceFlow ["Attendance Tab: 3-Step Drilldown Flow"]
            S1["🎓 Step 1: Academic Year Cards\n(1st, 2nd, 3rd, 4th Year)"] --> S2["🏢 Step 2: Department Cards\n(CSE, IT, ECE, MECH)"]
            S2 --> S3["🏫 Step 3: Section Cards\n(Section A, Section B — No Subjects)"]
            S3 --> S4["🃏 Full-Screen Tinder Swipe Deck\n• 👉 Swipe Right: Present (Green Stamp)\n• 👈 Swipe Left: Absent (Red Stamp)\n• ⏪ Undo Stack (Rollback mis-swipes)\n• 🔘 3-Thumb Buttons: [⏪] [🔴] [🟢]\n• 📳 Tactile Haptics (Click / Double Pulse)\n• 🔍 Jump to Reg No Drawer (Late Arrivals)"]
            S4 --> S5["📝 Pre-Submission Review Sheet\n• List of only Absent Students\n• 1-Tap 'Mark Present' Toggle\n• Optional Absent Remarks\n• [Confirm & Submit Attendance]"]
        end

        subgraph ClientServices ["Client Engine & Offline Persistence"]
            Ctx["⚡ AttendanceContext\n(Global State Provider)"]
            LocalDB[("💾 AsyncStorage\n• Offline Session Cache\n• Unsent Sync Queue\n• Student & Section Cache")]
            OTAMgr["🔄 Dual-Mode OTA Update Manager\n• Normal: Silent Background Download\n• Critical: Forced Reload Overlay"]
        end
    end

    %% ==========================================
    %% NETWORK & TRANSPORT
    %% ==========================================
    subgraph NetworkLayer ["🌐 NETWORK & SYNC LAYER"]
        DirectClient["@supabase/supabase-js Client\n(Direct HTTPS connection, no middle server)"]
        OfflineSync["Offline Queue Sync Worker\n(Auto-syncs when Wi-Fi/cellular restores)"]
        CDN["Supabase Global CDN\n(Fastly / Cloudflare)"]
    end

    %% ==========================================
    %% BACKEND & DATABASE
    %% ==========================================
    subgraph BackendLayer ["☁️ BACKEND LAYER: SUPABASE (POSTGRESQL)"]
        subgraph Database ["PostgreSQL Relational DB (7 Tables)"]
            T_Config[("erp_app_config\n• Lockout hours (24h)\n• OTA version manifest")]
            T_Faculty[("faculties\n• Employee ID, Name, Title\n• Department ID")]
            T_Dept[("departments\n• CSE, IT, ECE, MECH")]
            T_Student[("students\n• reg_no, Dept, Year, Section\n• Full Name, Phone, Avatar")]
            T_Sess[("attendance_sessions\n• Date, Slot, Dept, Year, Section")]
            T_Rec[("attendance_records\n• Status ('P' or 'A')\n• Remarks, Marked At")]
            T_Audit[("attendance_audit_logs\n• Old/New status, Timestamp")]
        end

        subgraph StorageBuckets ["Supabase Object Storage"]
            B1["🪣 student-avatars\n(400x400 WebP photos, ~30KB)"]
            B2["🪣 app-updates\n(OTA JS bundles, ~3MB)"]
        end

        subgraph Security ["Security & Integrity"]
            RLS["🛡️ Row-Level Security (RLS)\n• Public Read/Write Policies"]
            Cascade["🔗 ON UPDATE CASCADE\n(Instant referential updates)"]
        end
    end

    %% ==========================================
    %% CI/CD & DEVELOPER DEPLOYMENT
    %% ==========================================
    subgraph DevOps ["🚀 CI/CD & DEVELOPER COMMANDS"]
        CMD1["npm run update\n(Pushes Normal Silent Update)"]
        CMD2["npm run update:critical\n(Pushes Mandatory Immediate Reload)"]
    end

    %% ==========================================
    %% CONNECTIONS & DATAFLOW
    %% ==========================================
    T2 --> S1
    S5 --> Ctx
    Ctx <--> LocalDB
    Ctx <--> DirectClient
    LocalDB --> OfflineSync
    OfflineSync --> DirectClient

    DirectClient --> Database
    Database --- Security
    B1 --> CDN
    CDN --> ClientLayer
    B2 --> OTAMgr

    DevOps --> B2
    DevOps --> T_Config
```

---

## 2. Layer-by-Layer Architectural Breakdown

### A. Mobile Presentation Layer (React Native / Expo)
* **Framework**: React Native 0.86.3 + Expo 57 with TypeScript.
* **4-Tab Navigation**:
  1. **🏠 Home Screen**:
     * Header with dynamic time greeting (*Dr. Rajesh Sharma, CSE*).
     * Academic date and department badge.
     * Hero call-to-action button: **[ 🚀 Take Attendance Now ]** (switches directly to Attendance).
     * **Today's Activity Feed**: Displays sections marked today with present/total tallies and one-tap roster inspection.
  2. **📋 Attendance Screen**:
     * **Step 1**: 4 Academic Year Cards (1st, 2nd, 3rd, 4th Year).
     * **Step 2**: Department Cards (CSE, IT, ECE, MECH) with breadcrumb navigation.
     * **Step 3**: Section Cards (**Section A**, **Section B** — *strictly section-based, no subjects*).
     * **Tinder Swipe Deck**: 60fps PanResponder physics with rotation angle, Green `PRESENT` stamp, Red `ABSENT` stamp, 3 bottom thumb buttons (`[⏪] [🔴] [🟢]`), tactile haptics, and a search drawer for late arrivals.
     * **Pre-Submission Review Sheet**: Recap showing only absent students with 1-tap toggles to fix mis-swipes before final submission.
  3. **📜 History Screen**:
     * Chronological list of conducted section attendance sessions.
     * Filterable by Year (*All Years, Year 1, Year 2, Year 3, Year 4*).
     * Modal drilldown to view the full student roster (Present vs Absent badges).
     * CSV attendance report export.
  4. **👤 Profile Screen**:
     * Faculty identity, employee ID, and department info.
     * Supabase sync queue indicator with **[ Sync Now ]** button.
     * Dual-Mode OTA testing triggers.

---

### B. Offline-First Resilience & Sync Layer
* **Storage Engine**: `@react-native-async-storage/async-storage`.
* **Zero Signal Capability**:
  * Faculties can conduct roll calls in basement classrooms or lecture halls with zero cellular/Wi-Fi connection.
  * Marked attendance sessions are cached locally and placed into the sync queue.
  * When internet connectivity is restored, the `OfflineSyncWorker` automatically pushes queued sessions to Supabase without manual intervention.

---

### C. Backend Layer (Supabase / PostgreSQL)
* **Direct Mobile Connectivity**: The mobile app communicates directly with Supabase via `@supabase/supabase-js` without requiring an intermediate Node.js or Python backend server.
* **Dynamic Configuration (`erp_app_config`)**:
  * System parameters such as lockout edit windows (`lockout_hours: 24`) and OTA release manifests live in the database.
  * Adjusting a policy in Supabase instantly updates all faculty devices without touching mobile code.
* **Relational Data Model (7 Tables)**:
  * `departments`: Academic branches (CSE, IT, ECE, MECH).
  * `faculties`: Faculty profiles (Employee ID, name, designation, department).
  * `students`: Student identity anchored by `reg_no` (Registration Number), permanent department, academic year (1–4), section (`A`, `B`), legal full name, contact numbers, and avatar URL.
  * `attendance_sessions`: Conducted roll-call instances for a Department, Year, and Section with date, time slot, and completion status.
  * `attendance_records`: Individual student marks enforced by `status CHAR(1) CHECK (status IN ('P', 'A'))` with `ON UPDATE CASCADE`.
  * `attendance_audit_logs`: Audit trail logging who changed an attendance status, previous status, new status, and timestamp.
  * `erp_app_config`: Remote server configurations and OTA update manifests.
* **Supabase Storage Buckets**:
  * `student-avatars`: Dedicated S3-compatible bucket storing 400×400 compressed WebP student photos (~30KB each, easily holding 25,000+ students on the free tier).
  * `app-updates`: Hosts OTA JavaScript update bundles (~3MB).

---

### D. Dual-Mode OTA Update Deployment Pipeline
Allows frontend code updates and UI adjustments to be pushed silently over the air without rebuilding native Android APKs:

```
[ Developer Terminal ]
       │
       ├──► npm run update          ──► 'is_critical': false ──► Silent Background Download
       │                                                         • Subtle in-app banner
       │                                                         • Activates on next launch
       │                                                         • 0% classroom interruption
       │
       └──► npm run update:critical ──► 'is_critical': true  ──► Mandatory 1-Second Overlay
                                                                 • Forces immediate download
                                                                 • Restarts app in 1–2 seconds
                                                                 • Guarantees data consistency
```

---

## 3. Data Dictionary: Student & Attendance Records

```
┌────────────────────────────────────────────────────────┐
│                   students Table                       │
├─────────────────┬──────────────┬───────────────────────┤
│ Column          │ Type         │ Constraint / Notes    │
├─────────────────┼──────────────┼───────────────────────┤
│ id              │ UUID         │ PRIMARY KEY           │
│ reg_no          │ TEXT         │ NOT NULL UNIQUE       │
│ full_name       │ TEXT         │ NOT NULL              │
│ department_id   │ UUID         │ REFERENCES departments│
│ year            │ INT          │ CHECK (1 to 4)        │
│ section         │ TEXT         │ NOT NULL DEFAULT 'A'  │
│ email           │ TEXT         │ Student Email         │
│ phone           │ TEXT         │ Personal Mobile       │
│ parent_phone    │ TEXT         │ Parent Mobile (Alerts)│
│ address         │ TEXT         │ Residential Address   │
│ avatar_url      │ TEXT         │ CDN URL in Storage    │
│ created_at      │ TIMESTAMPTZ  │ DEFAULT NOW()         │
└─────────────────┴──────────────┴───────────────────────┘

┌────────────────────────────────────────────────────────┐
│              attendance_sessions Table                 │
├─────────────────┬──────────────┬───────────────────────┤
│ Column          │ Type         │ Constraint / Notes    │
├─────────────────┼──────────────┼───────────────────────┤
│ id              │ UUID         │ PRIMARY KEY           │
│ faculty_id      │ UUID         │ REFERENCES faculties  │
│ department_id   │ UUID         │ REFERENCES departments│
│ year            │ INT          │ CHECK (1 to 4)        │
│ section         │ TEXT         │ NOT NULL (e.g. 'A')   │
│ session_date    │ DATE         │ DEFAULT CURRENT_DATE  │
│ time_slot       │ TEXT         │ NOT NULL              │
│ status          │ TEXT         │ DEFAULT 'completed'   │
│ total_students  │ INT          │ Total headcount       │
│ present_count   │ INT          │ Count of 'P'          │
│ absent_count    │ INT          │ Count of 'A'          │
│ created_at      │ TIMESTAMPTZ  │ DEFAULT NOW()         │
└─────────────────┴──────────────┴───────────────────────┘

┌────────────────────────────────────────────────────────┐
│              attendance_records Table                  │
├─────────────────┬──────────────┬───────────────────────┤
│ Column          │ Type         │ Constraint / Notes    │
├─────────────────┼──────────────┼───────────────────────┤
│ id              │ UUID         │ PRIMARY KEY           │
│ session_id      │ UUID         │ REFERENCES sessions   │
│ student_id      │ UUID         │ REFERENCES students   │
│ status          │ CHAR(1)      │ CHECK ('P', 'A')      │
│ remarks         │ TEXT         │ Optional absent note  │
│ marked_at       │ TIMESTAMPTZ  │ DEFAULT NOW()         │
└─────────────────┴──────────────┴───────────────────────┘
```
