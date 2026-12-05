"use client";

import React from "react";
import Link from "next/link";
import {
  Compass,
  Cpu,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
} from "lucide-react";

interface NavbarProps {
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                灵站工坊
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                SubSite Cloud
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition"
            >
              <Compass className="w-4 h-4" />
              <span>站点广场</span>
            </Link>
            {user && (
              <>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>我的控制台</span>
                </Link>
                <Link
                  href="/dashboard/settings"
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600 transition"
                >
                  <Cpu className="w-4 h-4" />
                  <span>AI 模型设置</span>
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link
                href="/dashboard/settings"
                title="AI 模型设置"
                className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              >
                <Cpu className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>新建子站</span>
              </Link>
              <Link
                href="/dashboard"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-sm font-medium transition"
              >
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[100px] truncate">{user.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                title="退出登录"
                className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl text-slate-700 hover:bg-slate-100 text-sm font-medium transition"
              >
                登录
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
              >
                免费注册建站
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
