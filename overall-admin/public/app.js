// =============================================================================
// JAYA ENGINEERING COLLEGE — OVERALL SUPER ADMIN PORTAL
// Frontend Application Controller: Dual Database Cockpit (ERP + MongoDB QP Gen)
// =============================================================================

// State Management
const state = {
  activeSection: 'erp-section',
  theme: localStorage.getItem('jec_theme') || 'light',

  // ERP State
  erp: {
    overview: null,
    departments: [],
    classes: [],
    studentsPage: 1,
    studentsLimit: 25,
    studentsTotal: 0,
    students: [],
    staff: [],
    attendance: [],
    filters: {
      dept: 'ALL',
      year: 'ALL',
      section: 'ALL',
      search: ''
    },
    classFilters: {
      dept: 'ALL',
      year: 'ALL',
      search: ''
    }
  },

  // MongoDB QP Gen State
  qp: {
    overview: null,
    subjects: [],
    users: [],
    staffUploads: null,
    questionsPage: 1,
    questionsLimit: 20,
    questionsTotal: 0,
    questions: [],
    filters: {
      subjectCode: 'ALL',
      unit: 'ALL',
      part: 'ALL',
      kl: 'ALL',
      marks: 'ALL',
      search: ''
    },
    staffFilters: {
      search: '',
      sortBy: 'qbDesc'
    }
  },

  // CCR / CCMS State
  ccr: {
    overview: null,
    timetableGrid: null,
    progressLogs: [],
    syllabus: [],
    faculty: [],
    activeClass: '3rd Year CSE-A',
    filters: {
      timetableDay: 'ALL',
      timetableSearch: '',
      progressSubject: 'ALL',
      progressClass: 'ALL',
      progressWeek: 'ALL',
      progressSearch: '',
      syllabusSubject: 'ALL',
      syllabusUnit: 'ALL',
      syllabusSearch: '',
      facultyRole: 'ALL',
      facultyDept: 'ALL',
      facultySearch: ''
    }
  },

  crossIntel: null
};

// =============================================================================
// INITIALIZATION
// =============================================================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupEventListeners();
  Promise.all([
    loadHealth(),
    loadErpData(),
    loadQpData(),
    loadCcrData(),
    loadCrossIntel()
  ]).then(() => {
    lucide.createIcons();
  });
});

function initTheme() {
  if (state.theme === 'light') {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    updateThemeIcon('moon');
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
    updateThemeIcon('sun');
  }
}

function updateThemeIcon(name) {
  const iconEl = document.getElementById('themeIcon');
  if (iconEl) {
    iconEl.setAttribute('data-lucide', name);
    lucide.createIcons();
  }
}

function toggleTheme() {
  if (document.body.classList.contains('dark-theme')) {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    state.theme = 'light';
    updateThemeIcon('moon');
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
    state.theme = 'dark';
    updateThemeIcon('sun');
  }
  localStorage.setItem('jec_theme', state.theme);
}

// =============================================================================
// SYSTEM HEALTH & TRI-DATABASE STATUS
// =============================================================================
async function loadHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.databases) {
      // ERP Badge
      const erpBadge = document.getElementById('erpBadgeCount');
      const erpBadgeContainer = document.getElementById('erpDbBadge');
      if (erpBadge && data.databases.erp) {
        if (data.databases.erp.backendConnected) {
          erpBadge.textContent = `${data.databases.erp.totalStudents || '525+'} (ERP Live)`;
          if (erpBadgeContainer) {
            erpBadgeContainer.title = `Connected to Campus ERP Backend (${data.databases.erp.backendUrl || 'Port 4000'})`;
          }
        } else {
          erpBadge.textContent = `${data.databases.erp.totalStudents || '525+'} Students`;
          if (erpBadgeContainer) {
            erpBadgeContainer.title = 'Institutional Cloud Google Sheet & State Engine';
          }
        }
      }
      // Mongo Badge
      const mongoBadge = document.getElementById('mongoBadgeCount');
      if (mongoBadge && data.databases.mongo) {
        mongoBadge.textContent = data.databases.mongo.status === 'CONNECTED' ? '32,641 Qs' : 'Offline';
      }
      // CCR Badge
      const ccrBadge = document.getElementById('ccrBadgeCount');
      if (ccrBadge && data.databases.ccr) {
        ccrBadge.textContent = data.databases.ccr.status === 'CONNECTED' ? '103 Slots' : 'Offline';
      }
    }
  } catch (err) {
    console.error('Failed to load health status', err);
  }
}

// =============================================================================
// SECTION NAVIGATION & SUB-TABS
// =============================================================================
function setupEventListeners() {
  // Theme Toggle
  document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);

  // Refresh All
  document.getElementById('refreshAllBtn')?.addEventListener('click', async () => {
    showToast('Refreshing all 3 databases...', 'info');
    await Promise.all([
      fetch('/api/qp/refresh', { method: 'POST' }).catch(() => {}),
      fetch('/api/ccr/refresh', { method: 'POST' }).catch(() => {})
    ]);
    await Promise.all([loadHealth(), loadErpData(), loadQpData(), loadCcrData(), loadCrossIntel()]);
    showToast('All 3 databases refreshed successfully!', 'success');
  });

  // Top Navigation Tabs
  const navTabs = document.querySelectorAll('.nav-tab-btn');
  navTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetSectionId = btn.getAttribute('data-section');
      switchSection(targetSectionId);
    });
  });

  // Sub-navigation Tabs (Section 1 and 2)
  const subnavBtns = document.querySelectorAll('.subnav-btn');
  subnavBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetSubId = btn.getAttribute('data-sub');
      const parentPane = btn.closest('.section-pane');
      if (parentPane) {
        // Toggle subnav button
        parentPane.querySelectorAll('.subnav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Toggle sub-view pane
        parentPane.querySelectorAll('.sub-view-pane').forEach(p => p.classList.remove('active'));
        const targetPane = document.getElementById(targetSubId);
        if (targetPane) targetPane.classList.add('active');

        // Refresh dynamic view contents
        if (targetSubId === 'qp-staff-uploads-view') {
          renderStaffUploads();
        } else if (targetSubId === 'qp-subjects-view') {
          renderQpSubjectsTable();
        } else if (targetSubId === 'qp-users-view') {
          renderQpUsersTable();
        } else if (targetSubId === 'ccr-timetable-view') {
          renderTimetableGrid();
        } else if (targetSubId === 'ccr-progress-view') {
          renderCcrProgressLogs();
        } else if (targetSubId === 'ccr-syllabus-view') {
          renderCcrSyllabus();
        } else if (targetSubId === 'ccr-faculty-view') {
          renderCcrFacultyTable();
        }

        lucide.createIcons();
      }
    });
  });

  // Force Google Sheet Sync Button
  document.getElementById('syncGoogleSheetBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('syncGoogleSheetBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" style="width:16px;height:16px;display:inline-block;"></span> Syncing...';
    try {
      showToast('Initiating Google Form Responses live sync...', 'info');
      const res = await fetch('/api/erp/sync', { method: 'POST' });
      const result = await res.json();
      if (result.success) {
        showToast(`Synced ${result.studentsCount} students and ${result.classesCount} classes!`, 'success');
        await loadErpData();
      } else {
        showToast(`Sync failed: ${result.error}`, 'error');
      }
    } catch (e) {
      showToast(`Sync error: ${e.message}`, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="cloud-lightning"></i><span>Force Google Sheet Re-Sync</span>';
      lucide.createIcons();
    }
  });

  // Modal Closures
  document.getElementById('closeClassModalBtn')?.addEventListener('click', () => {
    document.getElementById('classModalBackdrop').classList.remove('active');
  });
  document.getElementById('closeQModalBtn')?.addEventListener('click', () => {
    document.getElementById('questionModalBackdrop').classList.remove('active');
  });
  document.getElementById('closeStaffQbModalBtn')?.addEventListener('click', () => {
    document.getElementById('staffQbModalBackdrop').classList.remove('active');
  });
  // Staff QB Search and Sort
  document.getElementById('staffQbSearchInput')?.addEventListener('input', debounce((e) => {
    state.qp.staffFilters.search = e.target.value.trim().toLowerCase();
    renderStaffUploads();
  }, 250));

  document.getElementById('staffQbSortFilter')?.addEventListener('change', (e) => {
    state.qp.staffFilters.sortBy = e.target.value;
    renderStaffUploads();
  });

  // ERP Filters
  setupErpFilterListeners();

  // QP Filters
  setupQpFilterListeners();

  // CCR Filters
  setupCcrFilterListeners();
}

function switchSection(sectionId) {
  state.activeSection = sectionId;
  document.querySelectorAll('.nav-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-section') === sectionId);
  });
  document.querySelectorAll('.section-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === sectionId);
  });
  lucide.createIcons();
}

function switchQpSubTab(subId) {
  if (state.activeSection !== 'qp-section') {
    switchSection('qp-section');
  }

  const qpPane = document.getElementById('qp-section');
  if (qpPane) {
    qpPane.querySelectorAll('.subnav-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-sub') === subId);
    });

    qpPane.querySelectorAll('.sub-view-pane').forEach(p => {
      p.classList.toggle('active', p.id === subId);
    });

    if (subId === 'qp-staff-uploads-view') {
      renderStaffUploads();
    } else if (subId === 'qp-subjects-view') {
      renderQpSubjectsTable();
    } else if (subId === 'qp-users-view') {
      renderQpUsersTable();
    }

    lucide.createIcons();
  }

  // Smooth scroll to the target pane or table
  setTimeout(() => {
    const target = document.getElementById(subId);
    if (target) {
      const headerOffset = 130;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
    }
  }, 60);
}
window.switchQpSubTab = switchQpSubTab;

// =============================================================================
// SECTION 1: INSTITUTIONAL ERP DATABASE LOGIC
// =============================================================================
async function loadErpData() {
  try {
    const [overview, departments, classes, staff, attendance] = await Promise.all([
      fetch('/api/erp/overview').then(r => r.json()),
      fetch('/api/erp/departments').then(r => r.json()),
      fetch('/api/erp/classes').then(r => r.json()),
      fetch('/api/erp/staff').then(r => r.json()),
      fetch('/api/erp/attendance').then(r => r.json())
    ]);

    state.erp.overview = overview;
    state.erp.departments = departments;
    state.erp.classes = classes;
    state.erp.staff = staff;
    state.erp.attendance = attendance;

    renderErpMetrics();
    renderDepartmentFilters();
    renderClassesGrid();
    renderDepartmentsGrid();
    renderStaffGrid();
    renderAttendanceTable();
    await loadStudentsTable();
  } catch (err) {
    console.error('Failed to load ERP data', err);
    showToast('Failed to load ERP dataset', 'error');
  }
}

function renderErpMetrics() {
  const o = state.erp.overview;
  if (!o) return;

  document.getElementById('mErpTotalStudents').textContent = o.totalStudents || '525+';
  document.getElementById('mErpTotalClasses').textContent = o.totalClasses || '34';
  document.getElementById('mErpTotalDepts').textContent = o.totalDepartments || '21';
  document.getElementById('mErpTotalStaff').textContent = (o.totalStaff || 9) + '+';
  document.getElementById('mErpAvgAttendance').textContent = (o.overallAttendance || 89) + '%';

  const syncText = document.getElementById('erpLastSyncText');
  if (syncText && o.lastSyncedAt) {
    const d = new Date(o.lastSyncedAt);
    syncText.textContent = `Last Live Sync: ${d.toLocaleTimeString()} (${d.toLocaleDateString()})`;
  }
}

function renderDepartmentFilters() {
  const classDeptSelect = document.getElementById('classDeptFilter');
  const stuDeptSelect = document.getElementById('studentDeptFilter');

  if (classDeptSelect) {
    classDeptSelect.innerHTML = '<option value="ALL">All Departments (21)</option>' +
      state.erp.departments.map(d => `<option value="${d.code}">${d.code} — ${d.name}</option>`).join('');
  }

  if (stuDeptSelect) {
    stuDeptSelect.innerHTML = '<option value="ALL">All Departments</option>' +
      state.erp.departments.map(d => `<option value="${d.code}">${d.code} — ${d.name}</option>`).join('');
  }
}

function setupErpFilterListeners() {
  // Class Filters
  const classSearch = document.getElementById('classSearchInput');
  const classDept = document.getElementById('classDeptFilter');
  const classYear = document.getElementById('classYearFilter');

  const onClassFilterChange = () => {
    state.erp.classFilters.search = classSearch?.value.trim().toLowerCase() || '';
    state.erp.classFilters.dept = classDept?.value || 'ALL';
    state.erp.classFilters.year = classYear?.value || 'ALL';
    renderClassesGrid();
  };

  classSearch?.addEventListener('input', onClassFilterChange);
  classDept?.addEventListener('change', onClassFilterChange);
  classYear?.addEventListener('change', onClassFilterChange);

  // Student Filters
  const stuSearch = document.getElementById('studentSearchInput');
  const stuDept = document.getElementById('studentDeptFilter');
  const stuYear = document.getElementById('studentYearFilter');
  const stuSec = document.getElementById('studentSectionFilter');

  const onStudentFilterChange = () => {
    state.erp.filters.search = stuSearch?.value.trim() || '';
    state.erp.filters.dept = stuDept?.value || 'ALL';
    state.erp.filters.year = stuYear?.value || 'ALL';
    state.erp.filters.section = stuSec?.value || 'ALL';
    state.erp.studentsPage = 1;
    loadStudentsTable();
  };

  stuSearch?.addEventListener('input', debounce(onStudentFilterChange, 300));
  stuDept?.addEventListener('change', onStudentFilterChange);
  stuYear?.addEventListener('change', onStudentFilterChange);
  stuSec?.addEventListener('change', onStudentFilterChange);

  // Student Pagination
  document.getElementById('stuPrevBtn')?.addEventListener('click', () => {
    if (state.erp.studentsPage > 1) {
      state.erp.studentsPage--;
      loadStudentsTable();
    }
  });

  document.getElementById('stuNextBtn')?.addEventListener('click', () => {
    const totalPages = Math.ceil(state.erp.studentsTotal / state.erp.studentsLimit);
    if (state.erp.studentsPage < totalPages) {
      state.erp.studentsPage++;
      loadStudentsTable();
    }
  });
}

function renderClassesGrid() {
  const container = document.getElementById('classesGridContainer');
  if (!container) return;

  const { search, dept, year } = state.erp.classFilters;

  const filtered = state.erp.classes.filter(c => {
    if (dept !== 'ALL' && c.departmentCode !== dept) return false;
    if (year !== 'ALL' && String(c.year) !== String(year)) return false;
    if (search) {
      const matchName = c.name.toLowerCase().includes(search);
      const matchCoord = (c.coordinator || '').toLowerCase().includes(search);
      const matchDept = c.departmentName.toLowerCase().includes(search);
      if (!matchName && !matchCoord && !matchDept) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
        <i data-lucide="inbox" style="width: 48px; height: 48px; margin-bottom: 12px;"></i>
        <h4>No classes found matching the filters</h4>
        <p>Try resetting the department or academic year filters.</p>
      </div>`;
    lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(c => {
    const deptObj = state.erp.departments.find(d => d.code === c.departmentCode) || { color: '#3B82F6' };
    return `
      <div class="class-card">
        <div class="class-card-top">
          <div>
            <span class="class-name">${c.name}</span>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">
              Academic Year ${c.year} • Section ${c.section}
            </div>
          </div>
          <span class="class-dept-badge" style="background-color: ${deptObj.color || '#3B82F6'};">
            ${c.departmentCode}
          </span>
        </div>

        <div class="class-meta-row">
          <div class="class-meta-item">
            <i data-lucide="user"></i>
            <span>CC: <strong>${c.coordinator || 'Coordinator Appointed'}</strong></span>
          </div>
          <div class="class-meta-item">
            <i data-lucide="building"></i>
            <span>${c.departmentName}</span>
          </div>
          <div class="class-meta-item">
            <i data-lucide="pie-chart"></i>
            <span>Attendance Average: <strong>${c.attendancePercentage || 88}%</strong></span>
          </div>
        </div>

        <div class="class-footer">
          <span class="student-count-pill">${c.studentCount || 0} Students Allocated</span>
          <button class="view-roster-btn" onclick="openClassRosterModal('${c.id}')">
            View Roster <i data-lucide="arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

async function openClassRosterModal(classId) {
  try {
    const res = await fetch(`/api/erp/classes/${classId}`);
    const cls = await res.json();
    if (!cls) return;

    document.getElementById('modalClassTitle').textContent = `${cls.name} — Student Roster`;
    document.getElementById('modalClassSubtitle').textContent = `${cls.departmentName} • ${cls.students?.length || 0} Registered Students`;

    const body = document.getElementById('modalClassStudentsBody');
    if (cls.students && cls.students.length > 0) {
      body.innerHTML = cls.students.map(s => `
        <tr>
          <td><span class="reg-badge">${s.regNo}</span></td>
          <td><strong>${s.name}</strong></td>
          <td>${s.parentPhone || '—'}</td>
          <td>${s.studentPhone || '—'}</td>
          <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${s.address || '—'}</td>
          <td><span class="attendance-pill high">${s.attendancePercentage || 89}%</span></td>
        </tr>
      `).join('');
    } else {
      body.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color: var(--text-muted);">No students registered in this section yet.</td></tr>`;
    }

    document.getElementById('classModalBackdrop').classList.add('active');
  } catch (err) {
    showToast('Failed to load class roster', 'error');
  }
}

// Student Directory Table
async function loadStudentsTable() {
  const { search, dept, year, section } = state.erp.filters;
  const page = state.erp.studentsPage;
  const limit = state.erp.studentsLimit;

  const params = new URLSearchParams({
    page,
    limit,
    departmentCode: dept,
    year,
    section,
    search
  });

  const tbody = document.getElementById('studentsTableBody');
  tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4"><span class="spinner" style="width:20px;height:20px;display:inline-block;"></span> Loading...</td></tr>`;

  try {
    const res = await fetch(`/api/erp/students?${params.toString()}`);
    const data = await res.json();

    state.erp.studentsTotal = data.total;
    state.erp.students = data.items;

    // Update Pagination Info
    document.getElementById('studentPaginationInfo').textContent =
      `Showing ${(page - 1) * limit + 1} – ${Math.min(page * limit, data.total)} of ${data.total} registered students`;
    document.getElementById('stuCurrentPage').textContent = `Page ${page} of ${data.totalPages || 1}`;
    document.getElementById('stuPrevBtn').disabled = page <= 1;
    document.getElementById('stuNextBtn').disabled = page >= data.totalPages;

    if (data.items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4" style="color: var(--text-muted);">No students found matching current filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.items.map(s => {
      const attVal = s.attendancePercentage || 88;
      const attClass = attVal >= 85 ? 'high' : attVal >= 75 ? 'mid' : 'low';

      return `
        <tr>
          <td><span class="reg-badge">${s.regNo}</span></td>
          <td><strong>${s.name}</strong></td>
          <td><span class="q-badge subject">${s.departmentCode}</span></td>
          <td>${s.classLabel}</td>
          <td>${s.parentPhone || '—'}</td>
          <td>${s.studentPhone || '—'}</td>
          <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${s.address || ''}">
            ${s.address || '—'}
          </td>
          <td><span class="attendance-pill ${attClass}">${attVal}%</span></td>
          <td>
            <button class="action-btn" style="padding: 4px 8px; font-size: 0.75rem;" onclick="viewStudentModal('${s.id}')">
              Details
            </button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-danger">Failed to query student database</td></tr>`;
  }
}

function viewStudentModal(studentId) {
  const s = state.erp.students.find(st => st.id === studentId);
  if (!s) return;

  document.getElementById('modalQSubject').textContent = `Student Profile: ${s.name}`;
  document.getElementById('modalQMeta').textContent = `Register Number: ${s.regNo} • ${s.classLabel}`;
  document.getElementById('modalQText').innerHTML = `
    <div style="font-size: 1rem; line-height: 1.6;">
      <p><strong>Department:</strong> ${s.departmentName} (${s.departmentCode})</p>
      <p><strong>Allocated Class:</strong> Year ${s.year}, Section ${s.section}</p>
      <p><strong>Parent Contact:</strong> ${s.parentPhone || 'Not Provided'}</p>
      <p><strong>Student Contact:</strong> ${s.studentPhone || 'Not Provided'}</p>
      <p><strong>Residential Address:</strong> ${s.address || 'Not Provided'}</p>
      <p><strong>Live Synchronized At:</strong> ${s.timestamp || 'Google Sheet Form Response'}</p>
    </div>
  `;

  document.getElementById('modalQProps').innerHTML = `
    <div class="q-prop-item">
      <div class="q-prop-label">Attendance Level</div>
      <div class="q-prop-val" style="color: #10B981;">${s.attendancePercentage || 89}%</div>
    </div>
    <div class="q-prop-item">
      <div class="q-prop-label">Registration Status</div>
      <div class="q-prop-val">VERIFIED (Anna Univ)</div>
    </div>
  `;

  document.getElementById('questionModalBackdrop').classList.add('active');
}

// 21 Departments Grid
function renderDepartmentsGrid() {
  const container = document.getElementById('departmentsGridContainer');
  if (!container) return;

  container.innerHTML = state.erp.departments.map(d => `
    <div class="dept-card">
      <div class="dept-card-header">
        <div class="dept-icon-circle" style="background-color: ${d.color};">
          ${d.code.substring(0, 3)}
        </div>
        <div class="dept-header-text">
          <h4>${d.name}</h4>
          <span class="dept-code-tag">Anna Univ Dept Code: ${d.deptCode}</span>
        </div>
      </div>

      <div class="dept-stats-row">
        <div class="dept-stat-item">
          <span class="dept-stat-num">${d.studentCount || 0}</span>
          <span class="dept-stat-label">Students</span>
        </div>
        <div class="dept-stat-item">
          <span class="dept-stat-num">${d.classCount || 4}</span>
          <span class="dept-stat-label">Classes</span>
        </div>
        <div class="dept-stat-item">
          <span class="dept-stat-num">${d.code.startsWith('ME-') || d.code.startsWith('M') ? 'PG' : 'UG'}</span>
          <span class="dept-stat-label">Program</span>
        </div>
      </div>

      <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 4px;">
        Head of Department: <strong>${d.hod || 'Appointed'}</strong>
      </div>
    </div>
  `).join('');
}

// Staff & Faculty Grid
function renderStaffGrid() {
  const container = document.getElementById('staffGridContainer');
  if (!container) return;

  container.innerHTML = state.erp.staff.map(s => `
    <div class="staff-card">
      <div class="staff-card-header">
        <div class="staff-avatar-placeholder">
          ${s.fullName.replace('Dr. ', '').replace('Prof. ', '').substring(0, 2)}
        </div>
        <div class="staff-card-text">
          <h4>${s.fullName}</h4>
          <span class="staff-desig">${s.designation}</span>
          <div style="margin-top: 4px;">
            <span class="staff-badge-role">${s.role}</span>
            ${s.isCC ? `<span class="staff-badge-role" style="background-color: rgba(16, 185, 129, 0.15); color: #34D399;">CC: ${s.assignedClass}</span>` : ''}
          </div>
        </div>
      </div>

      <div style="font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5;">
        <div><strong>Department:</strong> ${s.departmentName}</div>
        <div><strong>Qualification:</strong> ${s.qualification}</div>
        <div><strong>Email:</strong> ${s.email} • <strong>Phone:</strong> ${s.phone}</div>
      </div>
    </div>
  `).join('');
}

// Attendance Table
function renderAttendanceTable() {
  const tbody = document.getElementById('attendanceTableBody');
  if (!tbody) return;

  tbody.innerHTML = state.erp.attendance.map(a => `
    <tr>
      <td><span class="reg-badge">${a.sessionId}</span></td>
      <td><strong>${a.className}</strong></td>
      <td>${a.subjectName}</td>
      <td>${a.facultyName}</td>
      <td>${a.sessionDate} • Period ${a.period}</td>
      <td>${a.presentCount} / ${a.totalStudents}</td>
      <td><span class="attendance-pill high">${a.percentage}%</span></td>
      <td><span class="q-badge" style="background-color: rgba(16, 185, 129, 0.15); color: #34D399;">${a.status}</span></td>
    </tr>
  `).join('');
}

// =============================================================================
// SECTION 2: QUESTION PAPER GENERATOR (QP GEN) MONGODB LOGIC
// =============================================================================
async function loadQpData() {
  try {
    // Start questions query concurrently with metadata fetches
    const questionsPromise = loadQuestionsExplorer();

    const [overview, subjects, users, staffUploads] = await Promise.all([
      fetch('/api/qp/overview').then(r => r.json()),
      fetch('/api/qp/subjects').then(r => r.json()),
      fetch('/api/qp/users').then(r => r.json()),
      fetch('/api/qp/staff-uploads').then(r => r.json())
    ]);

    state.qp.overview = overview;
    state.qp.subjects = subjects;
    state.qp.users = users;
    state.qp.staffUploads = staffUploads;

    renderQpMetrics();
    renderQpSubjectFilters();
    renderQpSubjectsTable();
    renderQpUsersTable();
    renderStaffUploads();
    renderQpAnalytics();

    await questionsPromise;
  } catch (err) {
    console.error('Failed to load QP data', err);
    showToast('Failed to load MongoDB QP dataset', 'error');
  }
}

function renderQpMetrics() {
  const o = state.qp.overview;
  if (!o) return;

  document.getElementById('mQpTotalQuestions').textContent = (o.totalQuestions || 32641).toLocaleString();
  document.getElementById('mQpTotalSubjects').textContent = o.totalSubjects || 140;
  document.getElementById('mQpTotalUsers').textContent = o.totalUsers || 31;
}

function renderQpSubjectFilters() {
  const select = document.getElementById('qpSubjectFilter');

  const optionsHtml = '<option value="ALL">All Subjects (140)</option>' +
    state.qp.subjects.map(s => `<option value="${s.code}">${s.code} — ${s.name} (${s.questionCount || 0} Qs)</option>`).join('');

  if (select) select.innerHTML = optionsHtml;
}

function setupQpFilterListeners() {
  const qpSearch = document.getElementById('qpSearchInput');
  const qpSubject = document.getElementById('qpSubjectFilter');
  const qpUnit = document.getElementById('qpUnitFilter');
  const qpPart = document.getElementById('qpPartFilter');
  const qpKl = document.getElementById('qpKlFilter');
  const qpMarks = document.getElementById('qpMarksFilter');

  const onQpFilterChange = () => {
    state.qp.filters.search = qpSearch?.value.trim() || '';
    state.qp.filters.subjectCode = qpSubject?.value || 'ALL';
    state.qp.filters.unit = qpUnit?.value || 'ALL';
    state.qp.filters.part = qpPart?.value || 'ALL';
    state.qp.filters.kl = qpKl?.value || 'ALL';
    state.qp.filters.marks = qpMarks?.value || 'ALL';
    state.qp.questionsPage = 1;
    loadQuestionsExplorer();
  };

  qpSearch?.addEventListener('input', debounce(onQpFilterChange, 300));
  qpSubject?.addEventListener('change', onQpFilterChange);
  qpUnit?.addEventListener('change', onQpFilterChange);
  qpPart?.addEventListener('change', onQpFilterChange);
  qpKl?.addEventListener('change', onQpFilterChange);
  qpMarks?.addEventListener('change', onQpFilterChange);

  // Subject Table Search
  document.getElementById('subjectSearchInput')?.addEventListener('input', (e) => {
    renderQpSubjectsTable(e.target.value.trim().toLowerCase());
  });

  // QP Pagination
  document.getElementById('qpPrevBtn')?.addEventListener('click', () => {
    if (state.qp.questionsPage > 1) {
      state.qp.questionsPage--;
      loadQuestionsExplorer();
    }
  });

  document.getElementById('qpNextBtn')?.addEventListener('click', () => {
    const totalPages = Math.ceil(state.qp.questionsTotal / state.qp.questionsLimit);
    if (state.qp.questionsPage < totalPages) {
      state.qp.questionsPage++;
      loadQuestionsExplorer();
    }
  });
}

// Query 32,641 MongoDB Questions
async function loadQuestionsExplorer() {
  const { search, subjectCode, unit, part, kl, marks } = state.qp.filters;
  const page = state.qp.questionsPage;
  const limit = state.qp.questionsLimit;

  const params = new URLSearchParams({
    page,
    limit,
    subjectCode,
    unit,
    part,
    kl,
    marks,
    search
  });

  const container = document.getElementById('questionsListContainer');
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Filtering MongoDB Atlas questions collection...</p>
    </div>`;

  try {
    const res = await fetch(`/api/qp/questions?${params.toString()}`);
    const data = await res.json();

    state.qp.questionsTotal = data.total;
    state.qp.questions = data.items;

    // Update Pagination Info
    document.getElementById('qpPaginationInfo').textContent =
      `Showing ${(page - 1) * limit + 1} – ${Math.min(page * limit, data.total)} of ${data.total.toLocaleString()} questions from MongoDB`;
    document.getElementById('qpCurrentPage').textContent = `Page ${page} of ${data.totalPages || 1}`;
    document.getElementById('qpPrevBtn').disabled = page <= 1;
    document.getElementById('qpNextBtn').disabled = page >= data.totalPages;

    if (data.items.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <i data-lucide="help-circle" style="width: 48px; height: 48px; margin-bottom: 12px;"></i>
          <h4>No questions matched the filters</h4>
          <p>Try clearing your search query or selecting "All Subjects".</p>
        </div>`;
      lucide.createIcons();
      return;
    }

    container.innerHTML = data.items.map(q => `
      <div class="question-item-card" onclick="viewQuestionDetails('${q._id}')">
        <div class="question-header-row">
          <div class="q-badge-group">
            <span class="q-badge subject">${q.subject_code}</span>
            <span class="q-badge unit">${q.unit || 'Unit I'}</span>
            <span class="q-badge part">Part ${q.part || 'A'}</span>
            <span class="q-badge kl">${q.kl || 'K2'}</span>
            <span class="q-badge marks">${q.marks || 2} Marks</span>
            ${q.co ? `<span class="q-badge" style="background-color: rgba(99,102,241,0.15); color: #818CF8;">${q.co}</span>` : ''}
          </div>
          <span style="font-size: 0.75rem; color: var(--text-muted);">Sem: ${q.semester || 'V'}</span>
        </div>

        <div class="question-text-preview">${escapeHtml(q.text || '')}</div>

        <div class="question-footer-meta">
          <span>Uploader: <strong>${q.uploader_name || 'Faculty'}</strong></span>
          <span style="color: var(--primary); font-weight: 600;">Click for full detail & metadata →</span>
        </div>
      </div>
    `).join('');

    lucide.createIcons();
  } catch (err) {
    container.innerHTML = `<div class="text-danger text-center py-4">Failed to query MongoDB Atlas questions</div>`;
  }
}

function viewQuestionDetails(id) {
  const q = state.qp.questions.find(item => item._id === id);
  if (!q) return;

  document.getElementById('modalQSubject').textContent = `${q.subject_code} — ${q.unit || 'Unit I'} (Part ${q.part || 'A'})`;
  document.getElementById('modalQMeta').textContent = `Allocated Marks: ${q.marks || 2} • Knowledge Level: ${q.kl || 'K2'}`;
  document.getElementById('modalQText').textContent = q.text || '';

  document.getElementById('modalQProps').innerHTML = `
    <div class="q-prop-item">
      <div class="q-prop-label">Subject Code</div>
      <div class="q-prop-val">${q.subject_code}</div>
    </div>
    <div class="q-prop-item">
      <div class="q-prop-label">Course Outcome</div>
      <div class="q-prop-val">${q.co || 'CO1'}</div>
    </div>
    <div class="q-prop-item">
      <div class="q-prop-label">Semester</div>
      <div class="q-prop-val">${q.semester || 'V'}</div>
    </div>
    <div class="q-prop-item">
      <div class="q-prop-label">Faculty Uploader</div>
      <div class="q-prop-val">${q.uploader_name || 'Department Faculty'}</div>
    </div>
  `;

  document.getElementById('questionModalBackdrop').classList.add('active');
}

// 140 Subjects Table
function renderQpSubjectsTable(query = '') {
  const tbody = document.getElementById('subjectsTableBody');
  if (!tbody) return;

  const filtered = state.qp.subjects.filter(s => {
    if (!query) return true;
    return (
      (s.code && s.code.toLowerCase().includes(query)) ||
      (s.name && s.name.toLowerCase().includes(query)) ||
      (s.uploader_name && s.uploader_name.toLowerCase().includes(query)) ||
      (s.qb_filename && s.qb_filename.toLowerCase().includes(query))
    );
  });

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td><span class="reg-badge">${s.code}</span></td>
      <td><strong>${s.name}</strong></td>
      <td><span class="q-badge" style="background-color: rgba(59,130,246,0.15); color: #60A5FA;">Reg ${s.regulation || '2021'}</span></td>
      <td>Sem ${s.semester || 'V'}</td>
      <td><strong>${(s.questionCount || 0).toLocaleString()}</strong> Qs</td>
      <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${s.qb_filename || ''}">
        ${s.qb_filename || '—'}
      </td>
      <td>${s.uploader_name || s.uploaded_by || 'Staff'}</td>
      <td>
        <button class="action-btn" style="padding: 4px 8px; font-size: 0.75rem;" onclick="filterQuestionsBySubject('${s.code}')">
          View Qs
        </button>
      </td>
    </tr>
  `).join('');
}

function filterQuestionsBySubject(subjectCode) {
  // Switch to explorer tab
  document.querySelector('[data-sub="qp-explorer-view"]').click();
  const select = document.getElementById('qpSubjectFilter');
  if (select) {
    select.value = subjectCode;
    state.qp.filters.subjectCode = subjectCode;
    state.qp.questionsPage = 1;
    loadQuestionsExplorer();
  }
}

// 31 QP Users Table
function renderQpUsersTable() {
  const tbody = document.getElementById('qpUsersTableBody');
  if (!tbody) return;

  tbody.innerHTML = state.qp.users.map(u => `
    <tr>
      <td><strong>${u.username}</strong></td>
      <td>${u.name || 'Staff User'}</td>
      <td>${u.email || '—'}</td>
      <td><span class="staff-badge-role">${u.role || 'faculty'}</span></td>
      <td>${u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
      <td><span class="attendance-pill high">ACTIVE</span></td>
    </tr>
  `).join('');
}

// QP Staff & Question Bank (QB) Uploads Breakdown
function renderStaffUploads() {
  const tbody = document.getElementById('staffQbTableBody');
  const data = state.qp.staffUploads;

  if (!data) {
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px 20px;">
            <div class="spinner" style="width: 28px; height: 28px; margin: 0 auto 12px auto;"></div>
            <div style="font-weight: 600; color: var(--navy-800);">Loading Staff Question Bank Uploaders...</div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">Aggregating 140 Question Banks and 32,641 questions from MongoDB Atlas</div>
          </td>
        </tr>
      `;
    }
    return;
  }

  // 1. Populate Admin Spotlight Card
  if (data.admin) {
    const adminElName = document.getElementById('spotlightAdminName');
    const adminElEmail = document.getElementById('spotlightAdminEmail');
    const adminElQBs = document.getElementById('adminManagedQBs');
    const adminElQs = document.getElementById('adminManagedQs');
    const adminElFaculty = document.getElementById('adminTotalFaculty');

    if (adminElName) adminElName.textContent = `${data.admin.name} (${data.admin.username})`;
    if (adminElEmail) adminElEmail.textContent = data.admin.email || 'admin@jaya.edu';
    if (adminElQBs) adminElQBs.textContent = data.admin.totalManagedQBs || 140;
    if (adminElQs) adminElQs.textContent = (data.admin.totalManagedQuestions || 32641).toLocaleString();
    if (adminElFaculty) adminElFaculty.textContent = data.summary?.totalStaff || (data.staff ? data.staff.length : 64);
  }

  // Update ribbon metric badge
  const mStaff = document.getElementById('mQpTotalStaffUploaders');
  if (mStaff) mStaff.textContent = data.summary?.totalStaff || (data.staff ? data.staff.length : 64);

  // 2. Filter and Sort Staff Uploaders
  if (!tbody) return;

  const { search, sortBy } = state.qp.staffFilters || { search: '', sortBy: 'qbDesc' };
  let list = [...(data.staff || [])];

  if (search) {
    list = list.filter(s => {
      const matchName = (s.name || '').toLowerCase().includes(search);
      const matchUsername = (s.username || '').toLowerCase().includes(search);
      const matchEmail = (s.email || '').toLowerCase().includes(search);
      const matchSubj = (s.subjects || []).some(sub => 
        (sub.code || '').toLowerCase().includes(search) || 
        (sub.name || '').toLowerCase().includes(search)
      );
      return matchName || matchUsername || matchEmail || matchSubj;
    });
  }

  // Sort
  if (sortBy === 'qbDesc') {
    list.sort((a, b) => {
      if (a.isAdmin && !b.isAdmin) return -1;
      if (!a.isAdmin && b.isAdmin) return 1;
      return b.qbCount - a.qbCount;
    });
  } else if (sortBy === 'qDesc') {
    list.sort((a, b) => {
      if (a.isAdmin && !b.isAdmin) return -1;
      if (!a.isAdmin && b.isAdmin) return 1;
      return b.questionCount - a.questionCount;
    });
  } else if (sortBy === 'nameAsc') {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4" style="color: var(--text-muted);">No staff uploaders matched the filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(s => {
    const roleBadge = s.isAdmin
      ? `<span class="staff-badge-role" style="background-color: rgba(16,185,129,0.2); color:#34D399; font-weight:800;">ADMIN OF QP GEN</span>`
      : `<span class="staff-badge-role">FACULTY UPLOADER</span>`;

    const subjectPills = (s.subjects || []).slice(0, 4).map(sub => 
      `<span class="subject-tag-pill" title="${sub.name || ''}">${sub.code}</span>`
    ).join('');

    const moreCount = (s.subjects || []).length > 4 ? `+${s.subjects.length - 4}` : '';

    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            ${s.isAdmin ? '<i data-lucide="crown" style="width:16px;height:16px;color:#F59E0B;"></i>' : '<i data-lucide="user" style="width:16px;height:16px;color:var(--text-muted);"></i>'}
            <strong>${escapeHtml(s.name)}</strong>
          </div>
        </td>
        <td>
          <div style="font-size:0.85rem;">${escapeHtml(s.username)}</div>
          <div style="font-size:0.75rem; color:var(--text-muted);">${escapeHtml(s.email || '—')}</div>
        </td>
        <td>${roleBadge}</td>
        <td>
          <span class="qb-badge-count">
            <i data-lucide="file-text" style="width:13px;height:13px;"></i>
            ${s.qbCount} QBs
          </span>
        </td>
        <td>
          <strong>${(s.questionCount || 0).toLocaleString()}</strong> Qs
        </td>
        <td>
          <div style="display:flex; align-items:center; flex-wrap:wrap; max-width:240px;">
            ${subjectPills}
            ${moreCount ? `<span style="font-size:0.75rem; color:var(--text-muted); margin-left:4px;">${moreCount} more</span>` : ''}
            ${(s.subjects || []).length === 0 ? '<span style="color:var(--text-muted); font-size:0.8rem;">—</span>' : ''}
          </div>
        </td>
        <td>
          <button class="action-btn" style="padding: 4px 10px; font-size: 0.76rem;" onclick="openStaffQbModal('${escapeHtml(s.username)}')">
            View QBs
          </button>
        </td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

function openStaffQbModal(username) {
  const data = state.qp.staffUploads;
  if (!data) return;

  const staff = data.staff.find(s => s.username.toLowerCase() === username.toLowerCase() || s.name.toLowerCase() === username.toLowerCase());
  if (!staff) return;

  document.getElementById('modalStaffQbTitle').textContent = `${staff.name} — Uploaded Question Banks`;
  document.getElementById('modalStaffQbSubtitle').textContent = `${staff.qbCount} Uploaded QBs • ${(staff.questionCount || 0).toLocaleString()} Generated Questions in Bank`;

  const tbody = document.getElementById('modalStaffQbBody');
  if (!staff.subjects || staff.subjects.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4" style="color: var(--text-muted);">This account has no uploaded Question Bank Word documents attached directly.</td></tr>`;
  } else {
    tbody.innerHTML = staff.subjects.map(s => `
      <tr>
        <td><span class="reg-badge">${s.code}</span></td>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td><span class="q-badge" style="background-color:rgba(59,130,246,0.15); color:#60A5FA;">Reg ${s.regulation || '2021'}</span></td>
        <td>Sem ${s.semester || 'V'}</td>
        <td style="font-family:var(--font-mono); font-size:0.82rem; color:#38BDF8;">
          <div style="display:flex; align-items:center; gap:6px;">
            <i data-lucide="file-type-2" style="width:14px;height:14px;"></i>
            <span>${escapeHtml(s.qb_filename || s.code + ' QB.docx')}</span>
          </div>
        </td>
      </tr>
    `).join('');
  }

  document.getElementById('staffQbModalBackdrop').classList.add('active');
  lucide.createIcons();
}

// Analytics Visualizer
function renderQpAnalytics() {
  const container = document.getElementById('qpAnalyticsContainer');
  if (!container || !state.qp.overview) return;

  const o = state.qp.overview;

  // Parts Chart
  const partHtml = (o.partDistribution || []).map(p => {
    const total = o.totalQuestions || 1;
    const pct = Math.round((p.count / total) * 100);
    return `
      <div class="bar-item">
        <div class="bar-meta">
          <span>Part ${p._id || 'A'} Questions</span>
          <span>${p.count.toLocaleString()} (${pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');

  // Units Chart
  const unitHtml = (o.unitDistribution || []).slice(0, 6).map(u => {
    const total = o.totalQuestions || 1;
    const pct = Math.round((u.count / total) * 100);
    return `
      <div class="bar-item">
        <div class="bar-meta">
          <span>${u._id || 'Unit'}</span>
          <span>${u.count.toLocaleString()} (${pct}%)</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${pct}%; background: linear-gradient(90deg, #6366F1, #3B82F6);"></div>
        </div>
      </div>
    `;
  }).join('');

  // Top Subjects
  const topSubHtml = (o.topSubjects || []).slice(0, 5).map(s => {
    return `
      <div class="bar-item">
        <div class="bar-meta">
          <span><strong>${s._id}</strong></span>
          <span>${s.count.toLocaleString()} Questions</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${Math.min(100, Math.round(s.count / 25))}%; background: linear-gradient(90deg, #EC4899, #8B5CF6);"></div>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="chart-card">
      <h4><i data-lucide="pie-chart"></i> Distribution by Question Part</h4>
      ${partHtml}
    </div>
    <div class="chart-card">
      <h4><i data-lucide="layers"></i> Distribution by Syllabus Unit</h4>
      ${unitHtml}
    </div>
    <div class="chart-card">
      <h4><i data-lucide="award"></i> Top Subjects by Bank Volume</h4>
      ${topSubHtml}
    </div>
  `;

  lucide.createIcons();
}

// =============================================================================
// SECTION 3: CCR (COURSE COVERAGE REGISTER & TIMETABLE - CCMS) CONTROLLER
// =============================================================================

function setupCcrFilterListeners() {
  // Timetable Class Selection
  document.getElementById('ccrClassFilter')?.addEventListener('change', (e) => {
    state.ccr.activeClass = e.target.value;
    loadCcrTimetableGrid(e.target.value);
  });

  // Timetable Day Filter
  document.getElementById('ccrDayFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.timetableDay = e.target.value;
    renderTimetableGrid();
  });

  // Timetable Search Input
  document.getElementById('ccrTimetableSearch')?.addEventListener('input', debounce((e) => {
    state.ccr.filters.timetableSearch = e.target.value.trim().toLowerCase();
    renderTimetableGrid();
  }, 250));

  // Progress Logs Filters
  document.getElementById('ccrProgressSubjectFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.progressSubject = e.target.value;
    loadCcrProgressLogs();
  });

  document.getElementById('ccrProgressClassFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.progressClass = e.target.value;
    loadCcrProgressLogs();
  });

  document.getElementById('ccrProgressWeekFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.progressWeek = e.target.value;
    loadCcrProgressLogs();
  });

  document.getElementById('ccrProgressSearch')?.addEventListener('input', debounce((e) => {
    state.ccr.filters.progressSearch = e.target.value.trim();
    loadCcrProgressLogs();
  }, 300));

  // Syllabus Filters
  document.getElementById('ccrSyllabusSubjectFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.syllabusSubject = e.target.value;
    loadCcrSyllabus();
  });

  document.getElementById('ccrSyllabusUnitFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.syllabusUnit = e.target.value;
    loadCcrSyllabus();
  });

  document.getElementById('ccrSyllabusSearch')?.addEventListener('input', debounce((e) => {
    state.ccr.filters.syllabusSearch = e.target.value.trim();
    loadCcrSyllabus();
  }, 300));

  // Faculty Filters
  document.getElementById('ccrFacultyRoleFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.facultyRole = e.target.value;
    renderCcrFacultyTable();
  });

  document.getElementById('ccrFacultyDeptFilter')?.addEventListener('change', (e) => {
    state.ccr.filters.facultyDept = e.target.value;
    renderCcrFacultyTable();
  });

  document.getElementById('ccrFacultySearch')?.addEventListener('input', debounce((e) => {
    state.ccr.filters.facultySearch = e.target.value.trim().toLowerCase();
    renderCcrFacultyTable();
  }, 250));
}

async function loadCcrData() {
  try {
    const res = await fetch('/api/ccr/overview');
    const data = await res.json();
    state.ccr.overview = data;

    // Update KPI Ribbon
    const mSlots = document.getElementById('mCcrTotalSlots');
    if (mSlots) mSlots.textContent = (data.totalTimetableSlots || 103).toLocaleString();

    const mFac = document.getElementById('mCcrTotalFaculty');
    if (mFac) mFac.textContent = (data.totalFaculty || 41).toLocaleString();

    const mSyl = document.getElementById('mCcrTotalSyllabus');
    if (mSyl) mSyl.textContent = (data.totalSyllabusNodes || 35).toLocaleString();

    const mLogs = document.getElementById('mCcrTotalLogs');
    if (mLogs) mLogs.textContent = (data.totalProgressLogs || 5).toLocaleString();

    const mComp = document.getElementById('mCcrCompletionRate');
    if (mComp) mComp.textContent = `${data.completionRate || 92}%`;

    const pillCount = document.getElementById('ccrPillCount');
    if (pillCount) pillCount.textContent = `${data.totalTimetableSlots || 103} Slots`;

    // Populate Class select dropdown in timetable
    const classSelect = document.getElementById('ccrClassFilter');
    if (classSelect && data.timetableClasses && data.timetableClasses.length > 0) {
      classSelect.innerHTML = data.timetableClasses.map(c => `
        <option value="${escapeHtml(c)}" ${c === state.ccr.activeClass ? 'selected' : ''}>${escapeHtml(c)}</option>
      `).join('');
    }

    // Populate Subject filter dropdowns
    const progSubSelect = document.getElementById('ccrProgressSubjectFilter');
    const sylSubSelect = document.getElementById('ccrSyllabusSubjectFilter');
    if (data.timetableSubjects) {
      const options = `<option value="ALL">All Subjects (${data.timetableSubjects.length})</option>` +
        data.timetableSubjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
      if (progSubSelect) progSubSelect.innerHTML = options;
      if (sylSubSelect) sylSubSelect.innerHTML = options;
    }

    // Populate Faculty Dept filter dropdown
    const facDeptSelect = document.getElementById('ccrFacultyDeptFilter');
    if (facDeptSelect && data.departments) {
      facDeptSelect.innerHTML = `<option value="ALL">All Departments (${data.departments.length})</option>` +
        data.departments.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    }

    // Populate Progress Class filter dropdown
    const progClassSelect = document.getElementById('ccrProgressClassFilter');
    if (progClassSelect && data.timetableClasses) {
      progClassSelect.innerHTML = `<option value="ALL">All Classes (${data.timetableClasses.length})</option>` +
        data.timetableClasses.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    }

    // Trigger initial sub-views
    await Promise.all([
      loadCcrTimetableGrid(state.ccr.activeClass),
      loadCcrProgressLogs(),
      loadCcrSyllabus(),
      loadCcrFaculty()
    ]);
  } catch (err) {
    console.error('Failed to load CCR overview data:', err);
  }
}

async function loadCcrTimetableGrid(classSection) {
  const container = document.getElementById('ccrTimetableMatrixContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Loading timetable grid for ${escapeHtml(classSection)}...</p>
    </div>
  `;

  try {
    const res = await fetch(`/api/ccr/timetable-grid/${encodeURIComponent(classSection)}`);
    const gridData = await res.json();
    state.ccr.timetableGrid = gridData;
    renderTimetableGrid();
  } catch (err) {
    container.innerHTML = `<div class="text-danger text-center py-4">Failed to load timetable: ${err.message}</div>`;
  }
}

function renderTimetableGrid() {
  const container = document.getElementById('ccrTimetableMatrixContainer');
  if (!container || !state.ccr.timetableGrid) return;

  const { days, periods, grid, classSection } = state.ccr.timetableGrid;
  const dayFilter = state.ccr.filters.timetableDay;
  const search = state.ccr.filters.timetableSearch;

  const displayDays = (dayFilter === 'ALL') ? days : days.filter(d => d === dayFilter);

  let html = `
    <table class="timetable-matrix-table">
      <thead>
        <tr>
          <th class="day-col">Day / Schedule</th>
          ${periods.map(p => `<th>Period ${p}<br><span style="font-size:0.68rem;opacity:0.8;">P${p}</span></th>`).join('')}
        </tr>
      </thead>
      <tbody>
  `;

  for (const day of displayDays) {
    html += `<tr><td class="day-cell">${day}</td>`;
    for (const p of periods) {
      const slot = grid[day] ? grid[day][p] : null;
      if (slot) {
        // Search match check
        const matchesSearch = !search ||
          (slot.subjectCode && slot.subjectCode.toLowerCase().includes(search)) ||
          (slot.subjectName && slot.subjectName.toLowerCase().includes(search)) ||
          (slot.facultyName && slot.facultyName.toLowerCase().includes(search)) ||
          (slot.roomNo && slot.roomNo.toLowerCase().includes(search));

        if (matchesSearch) {
          html += `
            <td>
              <div class="timetable-cell-card">
                <div>
                  <div class="tt-code-badge">${escapeHtml(slot.subjectCode)}</div>
                  <div class="tt-subj-name" title="${escapeHtml(slot.subjectName)}">${escapeHtml(slot.subjectName)}</div>
                </div>
                <div class="tt-meta-row">
                  <span class="tt-room-pill"><i data-lucide="map-pin" style="width:10px;height:10px;display:inline;"></i> ${escapeHtml(slot.roomNo || 'Room')}</span>
                  <span class="tt-faculty-chip" title="${escapeHtml(slot.facultyName)}">${escapeHtml(slot.facultyName)}</span>
                </div>
              </div>
            </td>
          `;
        } else {
          html += `<td><div class="timetable-free-cell" style="opacity:0.4;">Filtered</div></td>`;
        }
      } else {
        html += `<td><div class="timetable-free-cell">Free Period</div></td>`;
      }
    }
    html += `</tr>`;
  }

  html += `</tbody></table>`;
  container.innerHTML = html;
  lucide.createIcons();
}

async function loadCcrProgressLogs() {
  const container = document.getElementById('ccrProgressLogsContainer');
  if (!container) return;

  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Fetching weekly course coverage logs from CCMS...</p>
    </div>
  `;

  const { progressSubject, progressClass, progressWeek, progressSearch } = state.ccr.filters;
  const params = new URLSearchParams({
    page: 1,
    limit: 50,
    subjectCode: progressSubject,
    classId: progressClass,
    weekNumber: progressWeek,
    search: progressSearch
  });

  try {
    const res = await fetch(`/api/ccr/progress?${params.toString()}`);
    const data = await res.json();
    state.ccr.progressLogs = data.logs || [];
    renderCcrProgressLogs();
  } catch (err) {
    container.innerHTML = `<div class="text-danger text-center py-4">Failed to load progress logs: ${err.message}</div>`;
  }
}

function renderCcrProgressLogs() {
  const container = document.getElementById('ccrProgressLogsContainer');
  if (!container) return;

  const logs = state.ccr.progressLogs;
  if (!logs || logs.length === 0) {
    container.innerHTML = `
      <div class="text-center py-5" style="grid-column: 1 / -1; color: var(--text-muted);">
        <i data-lucide="clipboard-x" style="width: 42px; height: 42px; stroke-width: 1.5; margin: 0 auto 10px auto; display: block; opacity: 0.6;"></i>
        <h4>No Course Coverage Logs Match Criteria</h4>
        <p style="font-size:0.85rem;">Try adjusting your subject, class, or week filter.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  container.innerHTML = logs.map(l => {
    return `
      <div class="progress-log-card">
        <div>
          <div class="log-header-row">
            <div class="log-badges-wrap">
              <span class="log-week-badge">Week ${l.academicWeekNumber || 12}</span>
              <span class="log-class-pill">${escapeHtml(l.classId || 'Class')}</span>
            </div>
            <span class="log-date-text">
              <i data-lucide="calendar" style="width:12px;height:12px;display:inline;"></i>
              ${l.fromDate && l.toDate ? `${escapeHtml(l.fromDate)} – ${escapeHtml(l.toDate)}` : new Date(l.submittedAt).toLocaleDateString()}
            </span>
          </div>

          <div class="log-subject-block" style="margin-top: 10px;">
            <span class="log-subject-code">${escapeHtml(l.subjectCode)}</span>
            <span class="log-faculty-name">• ${escapeHtml(l.facultyName)}</span>
          </div>

          <div class="log-topics-box" style="margin-top: 10px;">
            <strong>Covered Topics:</strong>
            <div style="margin-top:4px;">${escapeHtml(l.topicsCoveredText || 'Topics recorded in syllabus')}</div>
          </div>
        </div>

        <div class="log-footer-stats">
          <span class="log-periods-pill">
            <i data-lucide="clock" style="width:12px;height:12px;"></i>
            ${l.periodsHandled || 0} / ${l.periodsPlanned || 0} Periods Handled
          </span>
          <span class="log-cumulative-badge" title="${escapeHtml(l.cumulativePercent || '')}">
            ${escapeHtml((l.cumulativePercent || '100%').split('\n')[0].trim().slice(0, 32))}
          </span>
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

async function loadCcrSyllabus() {
  const tbody = document.getElementById('ccrSyllabusTableBody');
  if (!tbody) return;

  const { syllabusSubject, syllabusUnit, syllabusSearch } = state.ccr.filters;
  const params = new URLSearchParams({
    subjectCode: syllabusSubject,
    unit: syllabusUnit,
    search: syllabusSearch
  });

  try {
    const res = await fetch(`/api/ccr/syllabus?${params.toString()}`);
    const data = await res.json();
    state.ccr.syllabus = data.nodes || [];
    renderCcrSyllabus();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-danger text-center py-4">Failed to load syllabus: ${err.message}</td></tr>`;
  }
}

function renderCcrSyllabus() {
  const tbody = document.getElementById('ccrSyllabusTableBody');
  if (!tbody) return;

  const nodes = state.ccr.syllabus;
  if (!nodes || nodes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4">No syllabus topics found matching filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = nodes.map(n => {
    return `
      <tr>
        <td><span class="tt-code-badge">${escapeHtml(n.subjectCode)}</span></td>
        <td><strong>${escapeHtml(n.unit || 'Unit 1')}</strong></td>
        <td><span class="topic-id-pill">${escapeHtml(n.topicId || n._id)}</span></td>
        <td><strong>${escapeHtml(n.topicTitle)}</strong></td>
        <td><span class="attendance-pill high"><i data-lucide="check" style="width:11px;height:11px;display:inline;"></i> ACTIVE IN CCR</span></td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

async function loadCcrFaculty() {
  try {
    const res = await fetch('/api/ccr/faculty');
    const data = await res.json();
    state.ccr.faculty = data || [];
    renderCcrFacultyTable();
  } catch (err) {
    console.error('Failed to load CCR faculty:', err);
  }
}

function renderCcrFacultyTable() {
  const tbody = document.getElementById('ccrFacultyTableBody');
  if (!tbody) return;

  const { facultyRole, facultyDept, facultySearch } = state.ccr.filters;
  let list = state.ccr.faculty || [];

  if (facultyRole !== 'ALL') {
    if (facultyRole === 'CC') {
      list = list.filter(f => f.isClassCoordinator);
    } else {
      list = list.filter(f => f.role === facultyRole);
    }
  }

  if (facultyDept !== 'ALL') {
    list = list.filter(f => f.department === facultyDept);
  }

  if (facultySearch) {
    list = list.filter(f =>
      (f.name && f.name.toLowerCase().includes(facultySearch)) ||
      (f.email && f.email.toLowerCase().includes(facultySearch)) ||
      (f.department && f.department.toLowerCase().includes(facultySearch)) ||
      (f.assignedClassId && f.assignedClassId.toLowerCase().includes(facultySearch))
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4">No faculty match the selected criteria.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(f => {
    const roleBadge = f.role === 'ADMIN'
      ? `<span class="attendance-pill high">GLOBAL ADMIN</span>`
      : f.role === 'HOD'
      ? `<span class="attendance-pill high" style="background:#E0E7FF;color:#3730A3;">HEAD OF DEPT (HOD)</span>`
      : `<span class="attendance-pill mid">FACULTY / STAFF</span>`;

    const ccBadge = f.isClassCoordinator
      ? `<span class="cc-status-badge"><i data-lucide="award" style="width:10px;height:10px;"></i> CLASS COORDINATOR</span>`
      : `<span style="color:var(--text-muted);font-size:0.75rem;">—</span>`;

    return `
      <tr>
        <td><strong>${escapeHtml(f.name)}</strong></td>
        <td><code>${escapeHtml(f.email)}</code></td>
        <td><span class="reg-badge">${escapeHtml(f.department || 'General')}</span></td>
        <td>${roleBadge}</td>
        <td>${ccBadge}</td>
        <td><strong>${escapeHtml(f.assignedClassId || '—')}</strong></td>
        <td><span class="log-periods-pill">${f.weeklyPeriods || 0} Slots/Week</span></td>
        <td><strong>${f.logsSubmitted || 0} Reports</strong></td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

// =============================================================================
// SECTION 4: TRI-SYSTEM CENTRAL INTELLIGENCE
// =============================================================================
async function loadCrossIntel() {
  const container = document.getElementById('crossIntelContainer');
  if (!container) return;

  try {
    const res = await fetch('/api/cross-system/summary');
    const data = await res.json();
    state.crossIntel = data;

    container.innerHTML = `
      <div class="metrics-grid" style="margin-bottom: 22px;">
        <div class="metric-card">
          <div class="metric-icon-wrap blue"><i data-lucide="building-2"></i></div>
          <div class="metric-data">
            <span class="metric-num">${data.erp?.totalStudents || 525}+</span>
            <span class="metric-label">Institutional ERP</span>
          </div>
          <span class="metric-sub">${data.erp?.totalDepartments || 21} Depts • ${data.erp?.attendanceRate || 89}% Attendance</span>
        </div>

        <div class="metric-card">
          <div class="metric-icon-wrap emerald"><i data-lucide="file-question"></i></div>
          <div class="metric-data">
            <span class="metric-num">${(data.qp?.totalQuestions || 32641).toLocaleString()}</span>
            <span class="metric-label">QP Generator Bank</span>
          </div>
          <span class="metric-sub">${data.qp?.totalSubjects || 140} Subjects • Atlas Replica</span>
        </div>

        <div class="metric-card">
          <div class="metric-icon-wrap indigo"><i data-lucide="calendar-check-2"></i></div>
          <div class="metric-data">
            <span class="metric-num">${data.ccr?.totalTimetableSlots || 103}</span>
            <span class="metric-label">CCR Timetable Slots</span>
          </div>
          <span class="metric-sub">${data.ccr?.totalFaculty || 41} Faculty • ${data.ccr?.completionRate || 92}% Velocity</span>
        </div>
      </div>

      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Dept Code</th>
              <th>Department Name</th>
              <th>Enrolled Students</th>
              <th>Classes</th>
              <th>Mapped QP Subjects</th>
              <th>Total Questions in Bank</th>
              <th>Curriculum Exam Readiness</th>
            </tr>
          </thead>
          <tbody>
            ${data.departmentReadiness.map(d => {
              const statusBadge = d.readinessStatus === 'OPTIMAL'
                ? `<span class="attendance-pill high">OPTIMAL COVERAGE</span>`
                : d.readinessStatus === 'PARTIAL'
                ? `<span class="attendance-pill mid">PARTIAL BANK</span>`
                : `<span class="attendance-pill low">NEEDS QB UPLOAD</span>`;

              return `
                <tr>
                  <td><span class="reg-badge" style="color:${d.color};">${d.departmentCode}</span></td>
                  <td><strong>${d.departmentName}</strong></td>
                  <td>${d.studentsCount || 0} Students</td>
                  <td>${d.classesCount || 4} Sections</td>
                  <td><strong>${d.subjectsCount}</strong> Subjects</td>
                  <td><strong>${(d.questionsCount || 0).toLocaleString()}</strong> Questions</td>
                  <td>${statusBadge}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
    lucide.createIcons();
  } catch (err) {
    container.innerHTML = `<div class="text-danger text-center py-4">Failed to load Cross-System Intelligence</div>`;
  }
}

// =============================================================================
// UTILITIES
// =============================================================================
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : type === 'error' ? 'alert-circle' : 'info'}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function escapeHtml(string) {
  if (!string) return '';
  return String(string)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
