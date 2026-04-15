import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Eye, Bell, Shield, BarChart3 } from "lucide-react";

export function AppHeader({ unreadAlerts = 0 }: { unreadAlerts?: number }) {
  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-green-700 rounded-lg flex items-center justify-center">
            <Eye className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-900">PropFirmWatch</span>
        </Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link
            href="/firms"
            className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            <Shield className="w-4 h-4" />
            <span className="hidden sm:inline">Firms</span>
          </Link>
          <Link
            href="/alerts"
            className="text-gray-600 hover:text-gray-900 flex items-center gap-1 relative"
          >
            <Bell className="w-4 h-4" />
            <span className="hidden sm:inline">Alerts</span>
            {unreadAlerts > 0 && (
              <span className="absolute -top-1 -right-3 bg-red-500 text-white text-[10px] font-semibold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                {unreadAlerts > 99 ? "99+" : unreadAlerts}
              </span>
            )}
          </Link>
          <Link
            href="/compare"
            className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Compare</span>
          </Link>
          <Link
            href="/settings"
            className="text-gray-600 hover:text-gray-900 text-sm hidden sm:inline"
          >
            Settings
          </Link>
          <UserButton />

        </nav>
      </div>
    </header>
  );
}
