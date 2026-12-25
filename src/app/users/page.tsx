'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Header } from '@/components/Header';
import { isAdminRole, getRoleLabel } from '@/lib/roles';
import {
  UserCog,
  Plus,
  Shield,
  User,
  Users,
  Clock,
  Search,
  Monitor,
  Smartphone,
  Mail,
  AtSign,
  RefreshCw,
  CheckCircle,
  XCircle,
  X,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
} from 'lucide-react';

function formatThaiDateTime(iso?: string | null): string {
  if (!iso) return 'ยังไม่เคยเข้าใช้';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  return (
    d.toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' น.'
  );
}

export default function UsersPage() {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();

  const [users, setUsers] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [copiedPasswordId, setCopiedPasswordId] = useState<string | null>(null);

  // Tabs & Login History Logs (Admin / Admin Project)
  const [activeTab, setActiveTab] = useState<'list' | 'logs'>('list');
  const [loginLogs, setLoginLogs] = useState<any[]>([]);
  const [fetchingLogs, setFetchingLogs] = useState(false);
  const [filterUserId, setFilterUserId] = useState('');
  const [searchLog, setSearchLog] = useState('');

  const toggleRevealPassword = (id: string) => {
    setRevealedPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyPassword = async (id: string, pwd: string) => {
    try {
      await navigator.clipboard.writeText(pwd);
      setCopiedPasswordId(id);
      setTimeout(() => {
        setCopiedPasswordId((cur) => (cur === id ? null : cur));
      }, 1500);
    } catch {
      alert('ไม่สามารถคัดลอกรหัสผ่านได้');
    }
  };

  // Create Modal
  const [showModal, setShowModal] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const [saving, setSaving] = useState(false);

  // Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editId, setEditId] = useState('');
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCurrentPassword, setEditCurrentPassword] = useState('');
  const [editRole, setEditRole] = useState('staff');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!user) router.replace('/login');
    }
  }, [user, loading, router]);

  const loadUsers = async () => {
    setFetching(true);
    try {
      const res = await fetch('/api/users', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const loadLoginLogs = async (targetUserId = filterUserId) => {
    if (!user || !isAdminRole(user.role)) return;
    setFetchingLogs(true);
    try {
      const params = new URLSearchParams();
      if (targetUserId) params.set('userId', targetUserId);
      const res = await fetch(`/api/users/login-logs?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setLoginLogs(data.logs || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetchingLogs(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadUsers();
      if (isAdminRole(user.role)) {
        loadLoginLogs('');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (user && isAdminRole(user.role) && activeTab === 'logs') {
      loadLoginLogs(filterUserId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterUserId, activeTab]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password.trim()) {
      alert('กรุณากรอกชื่อ-นามสกุล และรหัสผ่าน');
      return;
    }
    if (!username.trim() && !email.trim()) {
      alert('กรุณากรอกอีเมล หรือ ชื่อผู้ใช้งาน (Username) อย่างน้อย 1 ช่อง');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim() || undefined,
          email: email.trim() || null,
          password: password.trim(),
          name: name.trim(),
          role,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowModal(false);
        setUsername('');
        setEmail('');
        setPassword('');
        setName('');
        setRole('staff');
        loadUsers();
      } else {
        alert(data.error || 'เกิดข้อผิดพลาดในการสร้างผู้ใช้งาน');
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (targetUser: any) => {
    setEditId(targetUser.id);
    setEditName(targetUser.name || '');
    setEditUsername(targetUser.username || '');
    setEditEmail(targetUser.email || '');
    setEditPassword('');
    setEditCurrentPassword('');
    setEditRole(targetUser.role || 'staff');
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !editName.trim() || !editUsername.trim()) {
      alert('กรุณากรอกชื่อและชื่อผู้ใช้งาน (Username)');
      return;
    }

    if (editId === user?.id && editPassword.trim() && !editCurrentPassword.trim()) {
      alert('กรุณาระบุรหัสผ่านเดิมเพื่อยืนยันการเปลี่ยนรหัสผ่าน');
      return;
    }

    setEditSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editId,
          name: editName.trim(),
          username: editUsername.trim(),
          email: editEmail.trim() || null,
          ...(isAdminRole(user?.role) ? { role: editRole } : {}),
          ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
          ...(editId === user?.id && editPassword.trim() ? { currentPassword: editCurrentPassword.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowEditModal(false);
        if (editId === user?.id) {
          refreshUser();
        }
        loadUsers();
      } else {
        alert(data.error || 'เกิดข้อผิดพลาดในการแก้ไขข้อมูลผู้ใช้');
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setEditSaving(false);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    if (!confirm(`คุณต้องการ${currentStatus ? 'ระงับการใช้งาน' : 'เปิดใช้งาน'} บัญชีนี้ใช่หรือไม่?`)) return;
    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: userId,
          isActive: !currentStatus,
        }),
      });
      if (res.ok) loadUsers();
    } catch {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  const handleDeleteUser = async (targetUser: any) => {
    const docCount = targetUser._count?.createdDocuments || 0;
    const msg =
      docCount > 0
        ? `ยืนยันการลบบัญชี "${targetUser.name}" (@${targetUser.username})?\n\nเอกสารจำนวน ${docCount} ฉบับที่บัญชีนี้สร้างไว้จะยังคงอยู่และถูกโอนชื่อผู้สร้างมาที่คุณแทน`
        : `ยืนยันการลบบัญชี "${targetUser.name}" (@${targetUser.username}) ออกจากระบบถาวร?`;

    if (!window.confirm(msg)) return;

    try {
      const res = await fetch(`/api/users?id=${encodeURIComponent(targetUser.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadUsers();
      } else {
        alert(data.error || 'ไม่สามารถลบบัญชีได้');
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการเชื่อมต่อ');
    }
  };

  if (loading || !user) return <div className="p-8 text-center text-slate-400">กำลังโหลดข้อมูล...</div>;

  return (
    <div className="flex-1 flex flex-col">
      <Header
        title="จัดการบัญชีผู้ใช้งาน (User Management)"
        subtitle="แก้ไขข้อมูลพนักงาน กำหนดสิทธิ์ Admin / Admin Project / Staff และตรวจสอบประวัติการเข้าใช้งาน"
        actions={
          isAdminRole(user?.role) ? (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
            >
              <Plus className="w-4 h-4" />
              เพิ่มบัญชีผู้ใช้ใหม่
            </button>
          ) : undefined
        }
      />

      <div className="p-6 space-y-4">
        {/* Tabs (Admin / Admin Project can view Login History) */}
        {isAdminRole(user.role) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold border-b-2 transition ${
                activeTab === 'list'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>รายชื่อผู้ใช้งาน</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-700 font-semibold">
                {users.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold border-b-2 transition ${
                activeTab === 'logs'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>ประวัติการเข้าใช้งาน</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-50 text-blue-700 font-semibold">
                {loginLogs.length}
              </span>
            </button>
          </div>
        )}

        {activeTab === 'list' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                <th className="p-3">ชื่อ-นามสกุล</th>
                <th className="p-3">ชื่อผู้ใช้ / อีเมล</th>
                {isAdminRole(user.role) && <th className="p-3">รหัสผ่าน (Password)</th>}
                <th className="p-3 text-center">สิทธิ์ (Role)</th>
                <th className="p-3 text-center">เอกสารที่สร้าง</th>
                {isAdminRole(user.role) && <th className="p-3">เข้าใช้ล่าสุด</th>}
                <th className="p-3 text-center">สถานะ</th>
                <th className="p-3 text-center">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fetching ? (
                <tr>
                  <td colSpan={isAdminRole(user.role) ? 8 : 6} className="p-8 text-center text-slate-400">
                    กำลังโหลดข้อมูลผู้ใช้...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition">
                    <td className="p-3 font-bold text-slate-800">{u.name}</td>
                    <td className="p-3">
                      <div className="font-mono text-slate-700">@{u.username}</div>
                      {u.email && <div className="text-[11px] text-slate-500">{u.email}</div>}
                    </td>
                    {isAdminRole(user.role) && (
                      <td className="p-3">
                        <div className="inline-flex items-center gap-2">
                          {u.password ? (
                            <>
                              <span
                                className={`font-mono min-w-[76px] ${
                                  revealedPasswords[u.id]
                                    ? 'text-slate-800 font-semibold'
                                    : 'text-slate-500 tracking-widest'
                                }`}
                              >
                                {revealedPasswords[u.id]
                                  ? u.password
                                  : '•'.repeat(Math.min(Math.max(u.password.length, 4), 10))}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleRevealPassword(u.id)}
                                className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                                title={revealedPasswords[u.id] ? 'ซ่อนรหัสผ่าน' : 'ดูรหัสผ่าน'}
                                aria-label={revealedPasswords[u.id] ? 'ซ่อนรหัสผ่าน' : 'ดูรหัสผ่าน'}
                              >
                                {revealedPasswords[u.id] ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {revealedPasswords[u.id] && (
                                <button
                                  type="button"
                                  onClick={() => handleCopyPassword(u.id, u.password)}
                                  className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                                  title="คัดลอกรหัสผ่าน"
                                  aria-label="คัดลอกรหัสผ่าน"
                                >
                                  {copiedPasswordId === u.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              {revealedPasswords[u.id] ? (
                                <span className="text-[11px] text-slate-400">
                                  ยังไม่บันทึก{' '}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEdit(u)}
                                    className="text-blue-600 hover:underline font-medium"
                                  >
                                    (ตั้งใหม่)
                                  </button>
                                </span>
                              ) : (
                                <span className="font-mono text-slate-400 tracking-widest min-w-[76px]">
                                  ••••••
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleRevealPassword(u.id)}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                                title={revealedPasswords[u.id] ? 'ซ่อน' : 'ดูรหัสผ่าน'}
                                aria-label={revealedPasswords[u.id] ? 'ซ่อน' : 'ดูรหัสผ่าน'}
                              >
                                {revealedPasswords[u.id] ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="p-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          u.role === 'admin'
                            ? 'bg-purple-100 text-purple-800 border border-purple-200'
                            : u.role === 'admin_project'
                              ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {getRoleLabel(u.role)}
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono font-bold text-slate-700">
                      {u._count?.createdDocuments || 0} ฉบับ
                    </td>
                    {isAdminRole(user.role) && (
                      <td className="p-3 text-slate-600 whitespace-nowrap">
                        {u.lastLoginAt ? (
                          <span className="font-medium text-slate-700">{formatThaiDateTime(u.lastLoginAt)}</span>
                        ) : (
                          <span className="text-slate-400">ยังไม่เคยเข้าใช้</span>
                        )}
                      </td>
                    )}
                    <td className="p-3 text-center">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-semibold">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          ใช้งานปกติ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 text-[11px] font-semibold">
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                          ถูกระงับ
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {(isAdminRole(user.role) || u.id === user.id) ? (
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="px-2.5 py-1 rounded text-[11px] font-semibold border border-blue-300 text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1 transition"
                            title="แก้ไขชื่อ, username หรือรหัสผ่าน"
                          >
                            <Edit2 className="w-3 h-3" />
                            แก้ไข
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">-</span>
                        )}
                        {isAdminRole(user.role) && u.id !== user.id && (
                          <>
                            <button
                              onClick={() => toggleUserStatus(u.id, u.isActive)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition ${
                                u.isActive
                                  ? 'text-amber-700 border-amber-300 hover:bg-amber-50'
                                  : 'text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                              }`}
                            >
                              {u.isActive ? 'ระงับบัญชี' : 'เปิดใช้งาน'}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="px-2.5 py-1 rounded text-[11px] font-semibold border border-rose-300 text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1 transition"
                              title="ลบบัญชีผู้ใช้นี้ออกจากระบบ"
                            >
                              <Trash2 className="w-3 h-3" />
                              ลบ
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        )}

        {/* TAB 2: Login History Logs */}
        {isAdminRole(user.role) && activeTab === 'logs' && (() => {
          const filteredLogs = loginLogs.filter((log) => {
            if (!searchLog.trim()) return true;
            const q = searchLog.trim().toLowerCase();
            return (
              (log.userName || '').toLowerCase().includes(q) ||
              (log.username || '').toLowerCase().includes(q) ||
              (log.email || '').toLowerCase().includes(q) ||
              (log.loginIdentifier || '').toLowerCase().includes(q) ||
              (log.device || '').toLowerCase().includes(q) ||
              (log.ip || '').toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchLog}
                      onChange={(e) => setSearchLog(e.target.value)}
                      placeholder="ค้นหาชื่อ, อีเมล, อุปกรณ์ หรือ IP..."
                      className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <select
                    value={filterUserId}
                    onChange={(e) => setFilterUserId(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">ผู้ใช้งานทุกคน</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} (@{u.username})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => loadLoginLogs(filterUserId)}
                    disabled={fetchingLogs}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium disabled:opacity-50 transition"
                    title="รีเฟรชประวัติการเข้าใช้งาน"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${fetchingLogs ? 'animate-spin' : ''}`} />
                    รีเฟรช
                  </button>
                </div>

                <div className="text-[11px] text-slate-500 font-medium">
                  แสดง <strong className="text-slate-800">{filteredLogs.length}</strong> รายการล่าสุด
                </div>
              </div>

              {/* Logs Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                      <th className="p-3">วัน-เวลาที่เข้าสู่ระบบ</th>
                      <th className="p-3">ผู้ใช้งาน</th>
                      <th className="p-3 text-center">สิทธิ์</th>
                      <th className="p-3">เข้าสู่ระบบด้วย</th>
                      <th className="p-3">อุปกรณ์ / เบราว์เซอร์</th>
                      <th className="p-3 font-mono">IP Address</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {fetchingLogs ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          กำลังโหลดประวัติการเข้าใช้งาน...
                        </td>
                      </tr>
                    ) : filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          ยังไม่มีประวัติการเข้าใช้งาน (ระบบจะเริ่มบันทึกอัตโนมัติตั้งแต่การเข้าสู่ระบบครั้งถัดไป)
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50 transition">
                          <td className="p-3 font-medium text-slate-700 whitespace-nowrap">
                            {formatThaiDateTime(log.createdAt)}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-800">{log.userName}</div>
                            <div className="text-[11px] text-slate-500">
                              @{log.username}
                              {log.email ? ` • ${log.email}` : ''}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                log.role === 'admin'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : log.role === 'admin_project'
                                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                    : 'bg-blue-100 text-blue-800 border border-blue-200'
                              }`}
                            >
                              {getRoleLabel(log.role)}
                            </span>
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                                log.loginMethod === 'email'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {log.loginMethod === 'email' ? (
                                <Mail className="w-3 h-3" />
                              ) : (
                                <AtSign className="w-3 h-3" />
                              )}
                              <span>{log.loginIdentifier}</span>
                            </span>
                          </td>
                          <td className="p-3 text-slate-600">
                            <div className="inline-flex items-center gap-1.5">
                              {log.isMobile ? (
                                <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                              ) : (
                                <Monitor className="w-3.5 h-3.5 text-slate-400" />
                              )}
                              <span>{log.device}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono text-slate-500">{log.ip}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <UserCog className="w-4 h-4 text-blue-600" />
                เพิ่มบัญชีผู้ใช้งานใหม่
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น นาย สมศักดิ์ ใจดี"
                  className="w-full border border-slate-300 rounded p-2"
                />
              </div>

              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  ข้อมูลสำหรับเข้าสู่ระบบ <span className="text-rose-500">*</span>{' '}
                  <span className="font-normal text-slate-500">(กรอกอีเมล หรือ Username อย่างน้อย 1 ช่อง)</span>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    อีเมล (Email)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="เช่น somsak@company.com"
                    className="w-full border border-slate-300 rounded p-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    ชื่อผู้ใช้งาน (Username){' '}
                    <span className="text-slate-400 font-normal">(เว้นว่างได้หากกรอกอีเมลแล้ว)</span>
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="เช่น somsak_j (ระบบสร้างอัตโนมัติจากอีเมลได้)"
                    className="w-full border border-slate-300 rounded p-2 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  รหัสผ่าน <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="รหัสผ่านเริ่มต้น..."
                  className="w-full border border-slate-300 rounded p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">บทบาท (Role)</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full border border-slate-300 rounded p-2 bg-white"
                >
                  <option value="staff">Staff (พนักงานทั่วไป - สร้างและแก้ไขเอกสาร)</option>
                  <option value="admin_project">Admin Project (สิทธิ์เทียบเท่า Admin)</option>
                  <option value="admin">Admin (ผู้ดูแลระบบ - จัดการสิทธิ์และการตั้งค่า)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
                >
                  {saving ? 'กำลังบันทึก...' : 'สร้างผู้ใช้'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Edit2 className="w-4 h-4 text-blue-600" />
                แก้ไขข้อมูลผู้ใช้งาน
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="เช่น นาย สมศักดิ์ ใจดี"
                  className="w-full border border-slate-300 rounded p-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  ชื่อผู้ใช้งาน (Username) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400 font-mono">@</span>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    placeholder="somsak_j"
                    className="w-full border border-slate-300 rounded p-2 pl-7 font-mono focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">ใช้สำหรับเข้าสู่ระบบ (ระบบจะตัดเครื่องหมาย @ ให้อัตโนมัติ)</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  อีเมล (Email) <span className="text-slate-400 font-normal">(ใช้เข้าสู่ระบบได้)</span>
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="เช่น somsak@company.com"
                  className="w-full border border-slate-300 rounded p-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  รหัสผ่านใหม่ (Password)
                </label>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน"
                  className="w-full border border-slate-300 rounded p-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">กรอกเฉพาะเมื่อต้องการเปลี่ยนรหัสผ่านใหม่เท่านั้น</p>
                {editId === user?.id && editPassword.trim() && (
                  <div className="mt-2.5">
                    <label className="block font-semibold text-slate-700 mb-1">
                      รหัสผ่านเดิม <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={editCurrentPassword}
                      onChange={(e) => setEditCurrentPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่านปัจจุบันเพื่อยืนยัน"
                      className="w-full border border-slate-300 rounded p-2 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  อีเมล (Email) <span className="text-slate-400 font-normal">(ใช้เข้าสู่ระบบได้)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="เช่น somsak@company.com"
                  className="w-full border border-slate-300 rounded p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">บทบาท (Role)</label>
                {isAdminRole(user?.role) ? (
                  <>
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value)}
                      disabled={editId === user?.id}
                      className="w-full border border-slate-300 rounded p-2 bg-white focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
                    >
                      <option value="staff">Staff (พนักงานทั่วไป - สร้างและแก้ไขเอกสาร)</option>
                      <option value="admin_project">Admin Project (สิทธิ์เทียบเท่า Admin)</option>
                      <option value="admin">Admin (ผู้ดูแลระบบ - จัดการสิทธิ์และการตั้งค่า)</option>
                    </select>
                    {editId === user?.id && (
                      <p className="text-[10px] text-slate-400 mt-0.5">ไม่สามารถเปลี่ยนสิทธิ์ของบัญชีตัวเองได้</p>
                    )}
                  </>
                ) : (
                  <div className="p-2 bg-slate-50 rounded border border-slate-200 text-slate-600 font-mono uppercase font-semibold">
                    {getRoleLabel(editRole)}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200 transition"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-4 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50 transition"
                >
                  {editSaving ? 'กำลังบันทึก...' : 'บันทึกการแก้ไข'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
