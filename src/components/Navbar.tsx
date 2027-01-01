"use client";

import React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Coins,
  Compass,
  Cpu,
  Flag,
  Globe2,
  Inbox,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { PassUiState } from "@/lib/pass/ui";
import { usePassBalance } from "@/components/pass/usePassBalance";

interface NavbarProps {
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    pointsBalance?: number;
  } | null;
  pass?: PassUiState | null;
}

interface NavMenuItem {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  // 管理员入口较多，2xl 以下只显示图标（普通入口 lg 以下只显示图标）
  compact?: boolean;
}

function NavLinkInner({
  label,
  icon: Icon,
  active,
  compact,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  compact?: boolean;
}) {
  const { pending } = useLinkStatus();
  const highlighted = active || pending;

  return (
    <>
      {pending && (
        <span
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-indigo-600 animate-pulse pointer-events-none"
        />
      )}
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl whitespace-nowrap transition ${
          highlighted
            ? "text-indigo-600 bg-indigo-50/90 font-semibold"
            : "text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80"
        }`}
      >
        {pending ? (
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
        ) : (
          <Icon className="w-4 h-4" />
        )}
        <span className={compact ? "hidden 2xl:inline" : "hidden lg:inline"}>{label}</span>
      </span>
    </>
  );
}

function MobileNavIconInner({
  icon: Icon,
  active,
}: {
  icon: LucideIcon;
  active: boolean;
}) {
  const { pending } = useLinkStatus();
  const highlighted = active || pending;

  return (
    <span
      className={`inline-flex items-center justify-center p-2 rounded-xl transition ${
        highlighted
          ? "text-indigo-600 bg-indigo-50"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {pending ? (
        <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
      ) : (
        <Icon className="w-4 h-4" />
      )}
    </span>
  );
}

export function Navbar({ user, pass }: NavbarProps) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { passState } = usePassBalance(pass);

  const isExploreActive =
    pathname === "/explore" || pathname.startsWith("/explore/");
  const isTemplatesActive =
    pathname === "/templates" || pathname.startsWith("/templates/");
  const isSettingsActive =
    pathname === "/dashboard/settings" ||
    pathname.startsWith("/dashboard/settings/") ||
    pathname === "/dashboard/admin/ai" ||
    pathname.startsWith("/dashboard/admin/ai/");
  const isAdminActive =
    pathname === "/dashboard/admin/users" ||
    pathname.startsWith("/dashboard/admin/users/");
  const isSitesAdminActive =
    pathname === "/dashboard/admin/sites" ||
    pathname.startsWith("/dashboard/admin/sites/");
  const isReportsActive =
    pathname === "/dashboard/admin/reports" ||
    pathname.startsWith("/dashboard/admin/reports/");
  const isLeadsActive =
    pathname === "/dashboard/leads" || pathname.startsWith("/dashboard/leads/");
  const isOverviewActive =
    pathname === "/dashboard/admin/overview" ||
    pathname.startsWith("/dashboard/admin/overview/");
  const isDashboardActive =
    pathname === "/dashboard" ||
    pathname === "/dashboard/new" ||
    pathname.startsWith("/dashboard/sites");

  const menuItems: NavMenuItem[] = [
    {
      href: "/explore",
      label: "站点广场",
      icon: Compass,
      active: isExploreActive,
    },
    {
      href: "/templates",
      label: "模板库",
      icon: LayoutTemplate,
      active: isTemplatesActive,
    },
    ...(user
      ? [
          {
            href: "/dashboard",
            label: "我的控制台",
            icon: LayoutDashboard,
            active: isDashboardActive,
          },
          {
            href: "/dashboard/leads",
            label: "留言收件箱",
            compact: true,
            icon: Inbox,
            active: isLeadsActive,
          },
          {
            href: "/dashboard/settings",
            label: user.role === "ADMIN" ? "模型与计费" : "AI 模型设置",
            icon: Cpu,
            active: isSettingsActive,
          },
          ...(user.role === "ADMIN"
            ? [
                {
                  href: "/dashboard/admin/overview",
                  label: "运营概览",
                  compact: true,
                  icon: Activity,
                  active: isOverviewActive,
                },
                ...(!pass?.enabled
                  ? [
                      {
                        href: "/dashboard/admin/users",
                        label: "账号审批",
                        compact: true,
                        icon: ShieldCheck,
                        active: isAdminActive,
                      },
                    ]
                  : []),
                {
                  href: "/dashboard/admin/sites",
                  label: "站点管理",
                  compact: true,
                  icon: Globe2,
                  active: isSitesAdminActive,
                },
                {
                  href: "/dashboard/admin/reports",
                  label: "举报处理",
                  compact: true,
                  icon: Flag,
                  active: isReportsActive,
                },
              ]
            : []),
        ]
      : []),
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <Layers className="w-5 h-5" />
            </div>
            <div className="hidden min-[440px]:block whitespace-nowrap">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                灵站工坊
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                SubSite Cloud
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-2 text-sm font-medium">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                aria-current={item.active ? "page" : undefined}
                title={item.label}
              >
                <NavLinkInner
                  label={item.label}
                  icon={item.icon}
                  active={item.active}
                  compact={item.compact}
                />
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <Link
            href="/explore"
            title="站点广场"
            onMouseEnter={() => router.prefetch("/explore")}
            className="md:hidden"
          >
            <MobileNavIconInner icon={Compass} active={isExploreActive} />
          </Link>
          <Link
            href="/templates"
            title="模板库"
            onMouseEnter={() => router.prefetch("/templates")}
            className="md:hidden"
          >
            <MobileNavIconInner icon={LayoutTemplate} active={isTemplatesActive} />
          </Link>
          {user ? (
            <>
              <Link
                href="/dashboard/leads"
                title="留言收件箱"
                onMouseEnter={() => router.prefetch("/dashboard/leads")}
                className="md:hidden"
              >
                <MobileNavIconInner icon={Inbox} active={isLeadsActive} />
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/dashboard/admin/overview"
                  title="运营概览"
                  onMouseEnter={() => router.prefetch("/dashboard/admin/overview")}
                  className="md:hidden"
                >
                  <MobileNavIconInner
                    icon={Activity}
                    active={isOverviewActive}
                  />
                </Link>
              )}
              {user.role === "ADMIN" && !pass?.enabled && (
                <Link
                  href="/dashboard/admin/users"
                  title="账号审批"
                  onMouseEnter={() => router.prefetch("/dashboard/admin/users")}
                  className="md:hidden"
                >
                  <MobileNavIconInner
                    icon={ShieldCheck}
                    active={isAdminActive}
                  />
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link
                  href="/dashboard/admin/sites"
                  title="站点管理"
                  onMouseEnter={() => router.prefetch("/dashboard/admin/sites")}
                  className="md:hidden"
                >
                  <MobileNavIconInner icon={Globe2} active={isSitesAdminActive} />
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link
                  href="/dashboard/admin/reports"
                  title="举报处理"
                  onMouseEnter={() => router.prefetch("/dashboard/admin/reports")}
                  className="md:hidden"
                >
                  <MobileNavIconInner icon={Flag} active={isReportsActive} />
                </Link>
              )}
              <Link
                href="/dashboard/settings"
                title={user.role === "ADMIN" ? "模型与计费" : "AI 模型设置"}
                onMouseEnter={() => router.prefetch("/dashboard/settings")}
                className="md:hidden"
              >
                <MobileNavIconInner icon={Cpu} active={isSettingsActive} />
              </Link>
              {passState?.enabled && passState.links && (
                <a
                  href={passState.links.shopUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="查看 Haowu 通行证点数余额或充值"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100/90 border border-amber-200/80 text-amber-800 text-xs sm:text-sm font-semibold whitespace-nowrap transition"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-600" />
                  <span className="tabular-nums">{passState.balance} 点</span>
                  <span className="hidden sm:inline text-amber-600/90 font-medium">
                    · 充值
                  </span>
                </a>
              )}
              <Link
                href="/dashboard/new"
                title="新建子站"
                onMouseEnter={() => router.prefetch("/dashboard/new")}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm whitespace-nowrap transition"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">新建子站</span>
              </Link>
              <Link
                href="/dashboard"
                onMouseEnter={() => router.prefetch("/dashboard")}
                className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-sm font-medium transition"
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
          ) : pass?.enabled ? (
            <>
              <a
                href="/auth/login"
                className="px-4 py-2 rounded-xl text-slate-700 hover:bg-slate-100 text-sm font-medium transition"
              >
                登录
              </a>
              <a
                href="/auth/login"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition"
              >
                免费注册建站
              </a>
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
