"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav() {
  const pathname = usePathname();

  const tabs = [
    { href: "/", label: "Research", match: ["/", "/report"] },
    { href: "/leads", label: "Lead Finder", match: ["/leads"] },
  ];

  return (
    <nav className="bg-gray-950 border-b border-gray-800 px-4 py-3 sticky top-0 z-50 safe-x" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-6">
        <Link href="/">
          <Image
            src="/scalers-logo.png"
            alt="Scalers Growth"
            width={110}
            height={36}
            className="object-contain"
            priority
          />
        </Link>
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const active = tab.match.includes(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`px-4 py-2.5 rounded-lg text-sm font-medium transition min-h-[44px] flex items-center ${
                  active
                    ? "bg-gray-800 text-white"
                    : "text-gray-400 hover:text-white hover:bg-gray-900"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
