# Campus ERP — Faculty Attendance Mobile Module 📱🎓

A modern, server-driven mobile attendance application tailored for university faculties, built with **React Native (Expo + TypeScript)** and powered by **Supabase (PostgreSQL)**.

Designed for high-speed, single-handed classroom roll-calls using an intuitive **Tinder-style swipe deck**, a **visual 3-step class selector**, and an offline-first architecture equipped with a **Dual-Mode OTA Update System**.

---

## 🚀 Key Features

### 1. 4-Tab Mobile Navigation
* **🏠 Home**:
  * Dynamic faculty greeting (*Dr. Rajesh Sharma, CSE*).
  * Quick academic date and department banner.
  * Hero **[ 🚀 Take Attendance Now ]** button for immediate roll-call access.
  * **Today's Activity Feed**: Live feed of classes marked today with attendance percentages and instant roster inspection.
* **📋 Attendance**:
  * **Visual 3-Step Card Drilldown**:
    * **Step 1**: 4 Academic Year Cards (1st Year, 2nd Year, 3rd Year, 4th Year)
    * **Step 2**: Department Cards (Computer Science, IT, ECE, Mechanical)
    * **Step 3**: Class Cards (**Class A**, **Class B** — *clean & class-based, no subjects*)
  * Tapping any class card launches the **Tinder Swipe Deck**!
* **📜 History**:
  * Chronological log of past conducted attendance sessions.
  * Year filtering (*All, 1st, 2nd, 3rd, 4th Year*).
  * Student roster drilldown modal (Present vs Absent lists).
  * CSV register export trigger.
* **👤 Profile**:
  * Faculty identity, employee ID, and department info.
  * Supabase cloud sync status with manual **[ Sync Now ]** button.
  * Dual-Mode OTA update testing controls.
  * Demo database reset option.

---

### 2. Classroom Tinder-Style Swipe Deck
* **Full-Screen Immersion**: Student photo, bold Registration Number (`22CS001`), and Name.
* **Binary Gestures & Actions**:
  * 👉 **Swipe Right**: Mark **Present** (Green `PRESENT` stamp + positive rotation physics).
  * 👈 **Swipe Left**: Mark **Absent** (Red `ABSENT` stamp + negative rotation physics).
  * ⏪ **Undo Button**: Instant rollback to previous card to fix mis-swipes.
  * 🔘 **Bottom Thumb Buttons**: `[ ⏪ Undo ]`  •  `[ 🔴 Absent ]`  •  `[ 🟢 Present ]` for easy one-handed operation.
  * 📳 **Haptic Feedback**: Crisp single click for Present, double vibration for Absent.
  * 🔍 **Jump to Student Drawer**: Search any student by registration number or name to quickly flip their status for late arrivals.

---

### 3. Pre-Submission Review & Verification Sheet
* Auto-triggers once the last student card is swiped.
* Summary header: `Total Enrolled`, `Present Count`, `Absent Count`, and `% Rate`.
* Shows a list of **only Absent Students**.
* **1-Tap Correction**: Tap *"Mark Present"* to fix any accidental mistake with a single touch.
* Optional remarks input per absent student (e.g. *Medical, Fever*).
* **[ Confirm & Submit Attendance ]**: Saves session atomically to storage and syncs to Supabase.

---

### 4. Dual-Mode OTA Update System (No APK Rebuilding)
Push code updates directly to faculties' phones without rebuilding native packages or waiting on app stores:

| Command | Update Type | Faculty Experience |
|---|---|---|
| `npm run update` | **Normal Update** | Downloads silently in background. Gentle banner appears: `✨ Update ready (v1.0.1) [ Restart ]`. Activates on next launch with **0% classroom interruption**. |
| `npm run update:critical` | **Critical Hotfix** | Forces a clean 1-second full-screen overlay: *"Applying critical update..."*. Downloads and reloads immediately in ~1–2 seconds. |

---

### 5. Server-Driven Database Architecture (Supabase / PostgreSQL)
* **PostgreSQL Schema (8 Tables)**: Defined in [`supabase/schema.sql`](file:///c:/Users/Deepak/Projects/ERP/supabase/schema.sql) with tables:
  * `departments`
  * `faculties` (Employee ID, name, designation, department)
  * `classes` (Years 1 to 4)
  * `students` (Registration numbers `reg_no`, CDN avatars)
  * `attendance_sessions`
  * `attendance_records` (with constraint `status IN ('P', 'A')`)
  * `attendance_audit_logs`
  * `erp_app_config` (Dynamic server settings)
* **Offline-First Resilience**: Uses `@react-native-async-storage/async-storage` for local caching so faculties can take attendance in basement classrooms without internet, syncing automatically once online.

---

## 📁 Project Structure

```
c:/Users/Deepak/Projects/ERP/
├── App.tsx                          # Root navigation & Supabase provider
├── app.json                         # Expo configuration
├── package.json                     # Scripts: start, web, update, update:critical
├── tsconfig.json                    # TypeScript configuration
├── scripts/
│   └── publish-update.js            # Dual-Mode OTA publisher script
├── supabase/
│   └── schema.sql                   # Complete PostgreSQL migration for Supabase
└── src/
    ├── config/
    │   └── supabase.ts              # Supabase client initialization
    ├── context/
    │   └── AttendanceContext.tsx    # App state, persistence & OTA updates
    ├── data/
    │   └── seedData.ts              # Initial departments, classes, students & sessions
    ├── services/
    │   ├── attendanceStorage.ts     # Offline-first storage & Supabase sync
    │   └── otaUpdateService.ts      # Dual-mode OTA update manager
    ├── theme/
    │   └── colors.ts                # ERP academic design tokens
    ├── types/
    │   └── attendance.ts            # Type definitions
    ├── components/
    │   ├── common/
    │   │   └── Header.tsx           # Reusable header component
    │   ├── attendance/
    │   │   ├── YearCard.tsx         # Step 1: Academic Year card
    │   │   ├── DepartmentCard.tsx   # Step 2: Department card
    │   │   ├── ClassCard.tsx        # Step 3: Class card
    │   │   ├── TinderDeck.tsx       # PanResponder swipe card stack
    │   │   ├── ThumbControls.tsx    # Bottom 3-button controls
    │   │   ├── JumpToRollModal.tsx  # Search modal for late arrivals
    │   │   └── ReviewSheet.tsx      # Absentee recap & submit sheet
    │   └── update/
    │       └── UpdateBanner.tsx     # Dual-mode update banner & overlay
    └── screens/
        ├── HomeScreen.tsx           # Tab 1: Home dashboard & today's activity
        ├── AttendanceScreen.tsx     # Tab 2: 3-step drilldown & Tinder deck
        ├── HistoryScreen.tsx        # Tab 3: Lecture session logs & CSV export
        ├── ProfileScreen.tsx        # Tab 4: Faculty settings, sync & OTA testing
        └── SessionDetailModal.tsx   # Past session roster inspector
```

---

## 🛠️ Getting Started

### 1. Installation
Clone the repository and install dependencies:
```bash
git clone https://github.com/deepak-raven/ERP.git
cd ERP
npm install
```

### 2. Environment Configuration
Create a `.env` file in the root directory (based on `.env.example`):
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```
*(Note: If keys are omitted, the application runs automatically in offline demo mode with rich preloaded seed data).*

### 3. Database Migration
To set up your Supabase database:
1. Open your [Supabase Dashboard](https://app.supabase.com).
2. Go to the **SQL Editor**.
3. Copy and run the SQL script from [`supabase/schema.sql`](file:///c:/Users/Deepak/Projects/ERP/supabase/schema.sql).

### 4. Running Locally

* **Start Expo Development Server**:
  ```bash
  npm run start
  ```
* **Preview in Web Browser**:
  ```bash
  npm run web
  ```
  *(Press `F12` and toggle device view for mobile screen ratios).*
* **Preview on Physical Phone**:
  * Open the **Expo Go** app on your phone (iOS / Android).
  * Scan the QR code displayed in your terminal.

---

## 📦 Deployment & OTA Updates

* **Publish Normal Update (Silent Background)**:
  ```bash
  npm run update
  ```
* **Publish Critical Hotfix (Immediate Forced Reload)**:
  ```bash
  npm run update:critical
  ```

---

## 📄 License
This project is licensed under the MIT License.
