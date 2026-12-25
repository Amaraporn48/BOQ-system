'use client';

import React, { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  Users,
  Clock,
  Plus,
  Search,
  Monitor,
  Smartphone,
  Mail,
  AtSign,
  CheckCircle2,
  Shield,
  UserCheck,
  Edit2,
  Trash2,
} from 'lucide-react';
import { Header } from '@/components/Header';

interface DemoUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'admin_project' | 'staff';
  docsCount: number;
  isActive: boolean;
  lastLoginAt: string;
}

interface DemoLoginLog {
  id: string;
  userId: string;
  userName: string;
  username: string;
  email: string;
  role: 'admin' | 'admin_project' | 'staff';
  loginMethod: 'email' | 'username';
  loginIdentifier: string;
  device: string;
  isMobile: boolean;
  ip: string;
  createdAt: string;
}

const INITIAL_USERS: DemoUser[] = [
  {
    id: 'u1',
    name: 'ceo',
    username: 'admin',
    email: 'ceo@technical-water.com',
    role: 'admin',
    docsCount: 14,
    isActive: true,
    lastLoginAt: '25 ธ.ค. 2569 10:15 น.',
  },
  {
    id: 'u2',
    name: 'พิษณุวัชร์ นันทวงศ์การ',
    username: 'phitsanuwat',
    email: 'phitsanuwat@technical-water.com',
    role: 'admin_project',
    docsCount: 28,
    isActive: true,
    lastLoginAt: '25 ธ.ค. 2569 09:42 น.',
  },
  {
    id: 'u3',
    name: 'วรัญญา คำดำ',
    username: 'waranya',
    email: 'waranya@technical-water.com',
    role: 'staff',
    docsCount: 19,
    isActive: true,
    lastLoginAt: '24 ธ.ค. 2569 16:50 น.',
  },
  {
    id: 'u4',
    name: 'สมชาย ใจดี',
    username: 'somchai',
    email: 'somchai@technical-water.com',
    role: 'staff',
    docsCount: 7,
    isActive: true,
    lastLoginAt: '23 ธ.ค. 2569 14:12 น.',
  },
];

const INITIAL_LOGS: DemoLoginLog[] = [
  {
    id: 'l1',
    userId: 'u1',
    userName: 'ceo',
    username: 'admin',
    email: 'ceo@technical-water.com',
    role: 'admin',
    loginMethod: 'username',
    loginIdentifier: 'admin',
    device: 'Chrome บน macOS',
    isMobile: false,
    ip: '182.232.114.28',
    createdAt: '25 ธ.ค. 2569 10:15 น.',
  },
  {
    id: 'l2',
    userId: 'u2',
    userName: 'พิษณุวัชร์ นันทวงศ์การ',
    username: 'phitsanuwat',
    email: 'phitsanuwat@technical-water.com',
    role: 'admin_project',
    loginMethod: 'email',
    loginIdentifier: 'phitsanuwat@technical-water.com',
    device: 'Edge บน Windows 11',
    isMobile: false,
    ip: '171.96.210.45',
    createdAt: '25 ธ.ค. 2569 09:42 น.',
  },
  {
    id: 'l3',
    userId: 'u3',
    userName: 'วรัญญา คำดำ',
    username: 'waranya',
    email: 'waranya@technical-water.com',
    role: 'staff',
    loginMethod: 'email',
    loginIdentifier: 'waranya@technical-water.com',
    device: 'Chrome บน Windows 11',
    isMobile: false,
    ip: '171.96.210.45',
    createdAt: '24 ธ.ค. 2569 16:50 น.',
  },
  {
    id: 'l4',
    userId: 'u1',
    userName: 'ceo',
    username: 'admin',
    email: 'ceo@technical-water.com',
    role: 'admin',
    loginMethod: 'username',
    loginIdentifier: 'admin',
    device: 'Safari บน iPhone',
    isMobile: true,
    ip: '49.228.88.102',
    createdAt: '24 ธ.ค. 2569 11:08 น.',
  },
  {
    id: 'l5',
    userId: 'u4',
    userName: 'สมชาย ใจดี',
    username: 'somchai',
    email: 'somchai@technical-water.com',
    role: 'staff',
    loginMethod: 'email',
    loginIdentifier: 'somchai@technical-water.com',
    device: 'Chrome บน Windows 10',
    isMobile: false,
    ip: '110.168.42.19',
    createdAt: '23 ธ.ค. 2569 14:12 น.',
  },
];

function RoleBadge({ role }: { role: DemoUser['role'] }) {
  if (role === 'admin') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
        <Shield className="w-3 h-3" />
        ADMIN
      </span>
    );
  }
  if (role === 'admin_project') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
        <Shield className="w-3 h-3" />
        ADMIN PROJECT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
      <UserCheck className="w-3 h-3" />
      STAFF
    </span>
  );
}

export default function DemoLoginLogsPage() {
  const [viewMode, setViewMode] = useState<'login' | 'users'>('login');
  const [usersTab, setUsersTab] = useState<'list' | 'logs'>('logs');

  const [users, setUsers] = useState<DemoUser[]>(INITIAL_USERS);
  const [logs, setLogs] = useState<DemoLoginLog[]>(INITIAL_LOGS);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [justLoggedInMsg, setJustLoggedInMsg] = useState('');

  // Logs filters
  const [filterUserId, setFilterUserId] = useState('');
  const [searchLog, setSearchLog] = useState('');

  const handleDemoLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const input = identifier.trim().toLowerCase();
    if (!input || !password) {
      setLoginError('กรุณากรอกอีเมลหรือชื่อผู้ใช้งาน และรหัสผ่าน');
      return;
    }

    const matched = users.find(
      (u) => u.username.toLowerCase() === input || u.email.toLowerCase() === input
    );

    if (!matched) {
      setLoginError(
        'ไม่พบบัญชีนี้ในตัวอย่าง (ลองกรอก admin หรือ waranya@technical-water.com หรือ phitsanuwat@technical-water.com)'
      );
      return;
    }

    const nowText = new Date().toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' น.';

    const isEmailInput = input.includes('@');
    const newLog: DemoLoginLog = {
      id: `l_${Date.now()}`,
      userId: matched.id,
      userName: matched.name,
      username: matched.username,
      email: matched.email,
      role: matched.role,
      loginMethod: isEmailInput ? 'email' : 'username',
      loginIdentifier: identifier.trim(),
      device: 'Chrome บน macOS (อุปกรณ์ปัจจุบัน)',
      isMobile: false,
      ip: '182.232.114.28',
      createdAt: nowText,
    };

    setLogs((prev) => [newLog, ...prev]);
    setUsers((prev) =>
      prev.map((u) => (u.id === matched.id ? { ...u, lastLoginAt: nowText } : u))
    );
    setJustLoggedInMsg(
      `บันทึกการเข้าสู่ระบบของ "${matched.name}" (เข้าด้วย${isEmailInput ? 'อีเมล' : 'ชื่อผู้ใช้'}: ${identifier.trim()}) ลงในประวัติเรียบร้อย`
    );
    setViewMode('users');
    setUsersTab('logs');
  };

  const filteredLogs = logs.filter((log) => {
    if (filterUserId && log.userId !== filterUserId) return false;
    if (searchLog.trim()) {
      const q = searchLog.trim().toLowerCase();
      return (
        log.userName.toLowerCase().includes(q) ||
        log.username.toLowerCase().includes(q) ||
        log.email.toLowerCase().includes(q) ||
        log.device.toLowerCase().includes(q) ||
        log.ip.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9]">
      {/* Subtle Demo Switcher Bar */}
      <div className="bg-slate-950 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 font-bold text-[10px]">
            DEMO (ยังไม่ Deploy เว็บจริง)
          </span>
          <span className="text-slate-300">ตัวอย่างระบบล็อกอินด้วยอีเมล/Username + ประวัติการเข้าใช้งาน</span>
        </div>

        <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('login')}
            className={`px-3 py-1 rounded-md font-semibold transition ${
              viewMode === 'login'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            1. หน้าเข้าสู่ระบบ (/login)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('users')}
            className={`px-3 py-1 rounded-md font-semibold transition ${
              viewMode === 'users'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            2. หน้าจัดการผู้ใช้ &amp; ประวัติเข้าใช้ (/users)
          </button>
        </div>
      </div>

      {/* VIEW 1: Exact Real Login Page */}
      {viewMode === 'login' && (
        <div className="flex-1 bg-slate-900 flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            {/* Logo and System Title — 100% identical to real /login */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white text-white shadow-xl mb-3 p-2">
                <img
                  src="/tw-icon.png"
                  alt="Technical Water Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-wide">TECHNICAL WATER</h1>
              <p className="text-sm text-slate-400 mt-1">ระบบจัดทำใบเสนอราคาและ BOQ กลาง</p>
            </div>

            {/* Card — 100% identical to real /login */}
            <div className="bg-white rounded-2xl shadow-2xl p-8 border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-1">เข้าสู่ระบบ (Sign In)</h2>
              <p className="text-xs text-slate-500 mb-6">
                เข้าสู่ระบบเพื่อจัดทำใบเสนอราคา BOQ และตรวจสอบเอกสารโครงการ
              </p>

              {loginError && (
                <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleDemoLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    อีเมล หรือ ชื่อผู้ใช้งาน (Email / Username)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="เช่น admin หรือ name@technical-water.com"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    รหัสผ่าน (Password)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่าน..."
                      className="w-full pl-9 pr-10 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
                      title={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm shadow-md transition"
                >
                  เข้าสู่ระบบ
                </button>
              </form>

              {/* Quick test fill buttons for demo only */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="text-[11px] font-semibold text-slate-500 mb-2">
                  ทดสอบกดเติมเร็ว (เฉพาะ Demo):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('admin');
                      setPassword('123456');
                    }}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition"
                  >
                    เข้าด้วย admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIdentifier('waranya@technical-water.com');
                      setPassword('123456');
                    }}
                    className="px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-medium transition"
                  >
                    เข้าด้วยอีเมล (waranya@...)
                  </button>
                </div>
              </div>
            </div>

            <div className="text-center text-xs text-slate-400 mt-6">
              © 2026 บริษัท เทคนิคอล วอเตอร์ จำกัด (TECHNICAL WATER CO.,LTD)
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: Exact Real Users Page with Tabs (Users List + Login History) */}
      {viewMode === 'users' && (
        <div className="flex-1 flex flex-col">
          <Header
            title="จัดการบัญชีผู้ใช้งาน (User Management)"
            subtitle="แก้ไขข้อมูลพนักงาน กำหนดสิทธิ์ Admin / Admin Project / Staff และตรวจสอบประวัติการเข้าใช้งาน"
            actions={
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
              >
                <Plus className="w-4 h-4" />
                เพิ่มบัญชีผู้ใช้ใหม่
              </button>
            }
          />

          <div className="p-6 space-y-4">
            {justLoggedInMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{justLoggedInMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setJustLoggedInMsg('')}
                  className="text-emerald-600 hover:underline text-[11px]"
                >
                  ปิด
                </button>
              </div>
            )}

            {/* Tabs matching /documents page style */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setUsersTab('list')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold border-b-2 transition ${
                  usersTab === 'list'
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
                onClick={() => setUsersTab('logs')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold border-b-2 transition ${
                  usersTab === 'logs'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>ประวัติการเข้าใช้งาน</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-blue-50 text-blue-700 font-semibold">
                  {logs.length}
                </span>
              </button>
            </div>

            {/* TAB 1: Users Table (with Email + Last Login column) */}
            {usersTab === 'list' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                      <th className="p-3">ชื่อ-นามสกุล</th>
                      <th className="p-3">ชื่อผู้ใช้ / อีเมล</th>
                      <th className="p-3 text-center">สิทธิ์ (Role)</th>
                      <th className="p-3 text-center">เอกสารที่สร้าง</th>
                      <th className="p-3">เข้าใช้ล่าสุด</th>
                      <th className="p-3 text-center">สถานะ</th>
                      <th className="p-3 text-center">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-bold text-slate-800">{u.name}</td>
                        <td className="p-3">
                          <div className="font-mono text-slate-700 font-medium">@{u.username}</div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </td>
                        <td className="p-3 text-center">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="p-3 text-center font-mono font-semibold text-slate-700">
                          {u.docsCount}
                        </td>
                        <td className="p-3 text-slate-600 font-medium">{u.lastLoginAt}</td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ใช้งานปกติ
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              className="p-1.5 rounded hover:bg-blue-50 text-blue-600 transition"
                              title="แก้ไข"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                              title="ลบ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 2: Login History Table */}
            {usersTab === 'logs' && (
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
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400">
                            ไม่พบประวัติการเข้าใช้งานตามเงื่อนไขที่เลือก
                          </td>
                        </tr>
                      ) : (
                        filteredLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-medium text-slate-700 whitespace-nowrap">
                              {log.createdAt}
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-slate-800">{log.userName}</div>
                              <div className="text-[11px] text-slate-500">
                                @{log.username} • {log.email}
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              <RoleBadge role={log.role} />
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
