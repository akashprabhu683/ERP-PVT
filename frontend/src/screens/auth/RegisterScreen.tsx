import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { superAdminApi, BackendDepartmentDTO } from '../../services/api/superAdminApi';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { PageContainer } from '../../components/common/PageContainer';
import { Badge } from '../../components/common/Badge';
import { validateEmail, validatePassword } from '../../utils/security';

interface RegisterScreenProps {
  onNavigateToLogin: () => void;
  onRegisterSuccess: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onNavigateToLogin,
  onRegisterSuccess,
}) => {
  const { register } = useAuth();

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [staffId, setStaffId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'FACULTY' | 'HOD'>('FACULTY');
  const [departmentId, setDepartmentId] = useState('dept-cse');
  const [age, setAge] = useState('');
  const [designation, setDesignation] = useState('');
  const [qualification, setQualification] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [departments, setDepartments] = useState<BackendDepartmentDTO[]>([]);

  useEffect(() => {
    let isMounted = true;
    superAdminApi
      .getDepartments()
      .then((depts) => {
        if (isMounted && depts && depts.length > 0) {
          setDepartments(depts);
          setDepartmentId(depts[0].id);
        }
      })
      .catch((err) => {
        console.warn('Failed to load departments for registration:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedDepartment =
    departments.find((d) => d.id === departmentId) || departments[0] || {
      id: departmentId,
      code: 'DEPT',
      name: 'Department',
      deptCode: '',
      icon: 'business',
      color: '#1E3A8A',
    };

  const handleRegister = async () => {
    // Basic Required Fields Check
    if (!fullName.trim() || !staffId.trim() || !email || !phone.trim() || !designation.trim() || !qualification.trim()) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    // 1. Strict Email Validation (Rejects leading, trailing, and internal whitespace)
    const emailRes = validateEmail(email);
    if (!emailRes.valid) {
      setErrorMessage(emailRes.error || 'Invalid email address.');
      return;
    }

    // 2. Strict Password Policy (8-128 chars, complexity, blacklist check, no trimming)
    const passRes = validatePassword(password);
    if (!passRes.valid) {
      setErrorMessage(passRes.error || 'Password does not meet institutional security requirements.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Password and Confirm Password do not match.');
      return;
    }

    const parsedAge = parseInt(age, 10);
    if (!parsedAge || parsedAge < 20 || parsedAge > 85) {
      setErrorMessage('Please enter a valid faculty age (20 - 85).');
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);

      await register({
        fullName,
        staffId,
        email,
        phone,
        role,
        departmentId: selectedDepartment.id,
        departmentName: selectedDepartment.name,
        age: parsedAge,
        designation,
        qualification,
        password,
      });

      onRegisterSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer maxWidth={540}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onNavigateToLogin} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleBox}>
          <Text style={styles.title}>Faculty Registration</Text>
          <Text style={styles.subtitle}>Apply for Department Membership & Access</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Institutional Compliance Notice */}
      <View style={styles.noticeBox}>
        <Ionicons name="information-circle" size={20} color={Colors.primary} style={{ marginTop: 2 }} />
        <View style={styles.noticeTextContainer}>
          <Text style={styles.noticeTitle}>Department Approval Workflow</Text>
          <Text style={styles.noticeBody}>
            Registration does not immediately grant attendance permissions. Your Department HOD must review and approve your credentials before class access is activated.
          </Text>
        </View>
      </View>

      <Card style={styles.formCard}>
        {errorMessage && (
          <View style={styles.errorAlert}>
            <Ionicons name="alert-circle" size={18} color={Colors.absentDark} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {/* ── 1. ROLE SELECTION (Faculty or HOD only!) ── */}
        <View style={styles.fieldSection}>
          <Text style={styles.sectionHeading}>1. SELECT APPLIED ROLE</Text>
          <Text style={styles.sectionSubtitle}>
            Principal/Admin authority is centralized and non-registrable.
          </Text>
          <View style={styles.roleRow}>
            <TouchableOpacity
              style={[styles.roleOption, role === 'FACULTY' && styles.roleOptionActive]}
              onPress={() => setRole('FACULTY')}
              activeOpacity={0.7}
            >
              <Ionicons
                name={role === 'FACULTY' ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={role === 'FACULTY' ? Colors.primary : Colors.textMuted}
              />
              <View style={styles.roleTextContainer}>
                <Text style={[styles.roleTitle, role === 'FACULTY' && styles.roleTitleActive]}>
                  Faculty
                </Text>
                <Text style={styles.roleDesc}>Teaching & roll call</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleOption, role === 'HOD' && styles.roleOptionActive]}
              onPress={() => setRole('HOD')}
              activeOpacity={0.7}
            >
              <Ionicons
                name={role === 'HOD' ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={role === 'HOD' ? Colors.primary : Colors.textMuted}
              />
              <View style={styles.roleTextContainer}>
                <Text style={[styles.roleTitle, role === 'HOD' && styles.roleTitleActive]}>
                  HOD
                </Text>
                <Text style={styles.roleDesc}>Department head</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── 2. DEPARTMENT SELECTION ── */}
        <View style={styles.fieldSection}>
          <Text style={styles.sectionHeading}>2. HOME DEPARTMENT</Text>
          <Text style={styles.sectionSubtitle}>Select your official academic department:</Text>
          <View style={styles.deptGrid}>
            {departments.map((dept) => {
              const isSelected = dept.id === departmentId;
              return (
                <TouchableOpacity
                  key={dept.id}
                  style={[styles.deptChip, isSelected && styles.deptChipActive]}
                  onPress={() => setDepartmentId(dept.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.deptCode, isSelected && styles.deptCodeActive]}>
                    {dept.code}
                  </Text>
                  <Text style={[styles.deptName, isSelected && styles.deptNameActive]} numberOfLines={1}>
                    {dept.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── 3. PERSONAL & PROFESSIONAL DETAILS ── */}
        <View style={styles.fieldSection}>
          <Text style={styles.sectionHeading}>3. IDENTITY & CREDENTIALS</Text>

          <Input
            label="Full Name (with Title)"
            placeholder="e.g. Dr. S. Vignesh"
            value={fullName}
            onChangeText={setFullName}
            icon="person-outline"
            required
          />

          <Input
            label="Staff ID / Faculty Registration Number"
            placeholder="e.g. FAC109, EMP4420"
            value={staffId}
            onChangeText={setStaffId}
            autoCapitalize="characters"
            icon="id-card-outline"
            required
            helperText="Official college identification issued by HR/Admin"
          />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Input
                label="Email Address"
                placeholder="faculty@college.edu"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                icon="mail-outline"
                required
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="Phone Number"
                placeholder="+91 98401 00000"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                icon="call-outline"
                required
              />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Input
                label="Age"
                placeholder="e.g. 34"
                value={age}
                onChangeText={setAge}
                keyboardType="numeric"
                icon="calendar-outline"
                required
              />
            </View>
            <View style={{ flex: 1.5 }}>
              <Input
                label="Designation"
                placeholder="e.g. Assistant Professor"
                value={designation}
                onChangeText={setDesignation}
                icon="briefcase-outline"
                required
              />
            </View>
          </View>

          <Input
            label="Academic Qualifications"
            placeholder="e.g. B.E., M.Tech., Ph.D."
            value={qualification}
            onChangeText={setQualification}
            icon="ribbon-outline"
            required
          />
        </View>

        {/* ── 4. SECURITY ── */}
        <View style={styles.fieldSection}>
          <Text style={styles.sectionHeading}>4. ACCOUNT SECURITY</Text>

          <Input
            label="Create Password"
            placeholder="Choose password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            icon="lock-closed-outline"
            required
          />

          <Input
            label="Confirm Password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            icon="shield-checkmark-outline"
            required
          />
        </View>

        <Button
          title={loading ? 'Submitting Application...' : 'Submit Department Registration'}
          onPress={handleRegister}
          loading={loading}
          variant="primary"
          size="lg"
          icon="checkmark-circle-outline"
          style={{ marginTop: 12 }}
        />

        <View style={styles.loginRow}>
          <Text style={styles.loginLabel}>
            Already have an approved account?{' '}
            <Text style={styles.loginLink} onPress={onNavigateToLogin}>
              Sign In
            </Text>
          </Text>
        </View>
      </Card>
    </PageContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  noticeBox: {
    flexDirection: 'row',
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 10,
    width: '100%',
  },
  noticeTextContainer: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
  noticeBody: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  formCard: {
    padding: 20,
    width: '100%',
    marginBottom: 30,
  },
  errorAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.absentSoft,
    borderWidth: 1,
    borderColor: Colors.absentBorder,
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: Colors.absentDark,
    fontWeight: '600',
    flex: 1,
  },
  fieldSection: {
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 16,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  roleOptionActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  roleTextContainer: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  roleTitleActive: {
    color: Colors.primary,
  },
  roleDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  deptGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  deptChip: {
    width: '48%',
    backgroundColor: Colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  deptChipActive: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  deptCode: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  deptCodeActive: {
    color: Colors.primary,
  },
  deptName: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  deptNameActive: {
    color: Colors.primaryDark,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  loginRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  loginLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  loginLink: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.primary,
  },
});
