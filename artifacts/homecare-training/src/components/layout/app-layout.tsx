import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Library, 
  Users, 
  Settings, ListChecks,
  LogOut,
  LayoutGrid,
  BookOpen,
  HeartHandshake,
  Award,
  FileCheck2,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import logo from "@assets/Unique_logo_nov_1780934385763.png";
import { NotificationsBell } from "@/components/notifications-bell";

export function AppLayout({ children, onSignOut }: { children: React.ReactNode; onSignOut?: () => void }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "My Training", href: "/my-training", icon: BookOpen },
    { name: "Course Library", href: "/courses", icon: Library },
    { name: "My Team", href: "/trainees", icon: Users },
    { name: "Training Matrix", href: "/training-matrix", icon: LayoutGrid },
    { name: "Care Certificate 1–16", href: "/admin/care-certificate", icon: Award },
    { name: "Certificate Audit", href: "/admin/certificates", icon: FileCheck2 },
    { name: "Retake Sign-Offs", href: "/admin/retake-sign-offs", icon: ShieldCheck },
    { name: "Service Users", href: "/admin/clients", icon: HeartHandshake },
    { name: "Training Coverage", href: "/admin/training-coverage", icon: ListChecks },
    { name: "Admin Setup", href: "/admin/courses", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-card border-b md:border-b-0 md:border-r border-border flex flex-col">
        <div className="p-4 md:p-5 border-b border-border flex items-center justify-between gap-3">
          <img src={logo} alt="Unique Homecare" className="h-9 md:h-10 w-auto object-contain" />
          <div className="flex items-center gap-1 md:hidden">
            <NotificationsBell />
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5"
              aria-expanded={menuOpen}
              aria-controls="admin-navigation"
              onClick={() => setMenuOpen(o => !o)}
              data-testid="button-toggle-menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
              Menu
            </Button>
          </div>
        </div>

        <div className={`${menuOpen ? "flex" : "hidden"} md:flex flex-1 flex-col`}>
        <nav id="admin-navigation" aria-label="Main navigation" className="flex-1 px-4 py-3 md:py-0 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.name} 
                href={item.href}
                data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors text-sm font-medium ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <item.icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <Avatar className="h-9 w-9">
              <AvatarImage src="" />
              <AvatarFallback className="bg-secondary/20 text-secondary-foreground">UH</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">Unique Homecare</p>
              <p className="text-xs text-muted-foreground truncate">Training Manager</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground" data-testid="button-logout" onClick={onSignOut}>
            <LogOut size={16} className="mr-2" />
            Switch User
          </Button>
        </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <header className="hidden md:flex h-16 items-center justify-end px-8 border-b border-border bg-card/50 backdrop-blur-sm z-10 sticky top-0">
          <NotificationsBell />
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
