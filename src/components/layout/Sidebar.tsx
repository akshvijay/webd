import {
  Calendar,
  Clock,
  FolderOpen,
  Heart,
  Lock,
  LogOut,
  Pill,
  User,
  X,
} from 'lucide-react';
import type { RecordSection } from '../../types/medical';

interface SidebarProps {
  activeSection: RecordSection;
  onSelectSection: (section: RecordSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const spaceNav: Array<{
    id: RecordSection;
    label: string;
    icon: typeof Clock;
  }> = [
    { id: 'story', label: 'My health story', icon: Clock },
    { id: 'folders', label: 'Medical folders', icon: FolderOpen },
    { id: 'cabinet', label: 'Medication cabinet', icon: Pill },
    { id: 'allergy-passport', label: 'Allergy passport', icon: Heart },
    { id: 'visits', label: 'Doctor visits', icon: Calendar },
  ];

  const handleNavClick = (id: RecordSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between border-r border-[#EAE7DE] bg-[#FDFCF9]">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-6 pt-6 pb-5">
          <button
            type="button"
            onClick={() => handleNavClick('story')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E462F] text-white shadow-xs">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
              >
                <path d="M12 4v16M5.07 8l13.86 8M18.93 8L5.07 16" />
              </svg>
            </div>
            <div>
              <span className="font-serif-editorial block text-xl font-bold leading-none tracking-tight text-[#1C241E]">
                MediVault
              </span>
              <span className="mt-1 block text-[10px] font-semibold tracking-[0.14em] text-[#667067]">
                PERSONAL HEALTH ARCHIVE
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-[#667067] hover:bg-[#F2EFE7] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-6 px-4 pt-3" aria-label="Primary">
          <div>
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-[#7B847B]">
              YOUR SPACE
            </p>
            <div className="space-y-1">
              {spaceNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] transition ${
                      isActive
                        ? 'bg-[#E7EFE4] font-semibold text-[#1E462F]'
                        : 'font-medium text-[#39423A] hover:bg-[#F3F1EA] hover:text-[#1C241E]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#1E462F]' : 'text-[#5C665D]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.14em] text-[#7B847B]">
              PERSONAL
            </p>
            <button
              type="button"
              onClick={() => handleNavClick('personal')}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] transition ${
                activeSection === 'personal'
                  ? 'bg-[#E7EFE4] font-semibold text-[#1E462F]'
                  : 'font-medium text-[#39423A] hover:bg-[#F3F1EA] hover:text-[#1C241E]'
              }`}
            >
              <User
                className={`h-4 w-4 shrink-0 ${
                  activeSection === 'personal' ? 'text-[#1E462F]' : 'text-[#5C665D]'
                }`}
              />
              <span>Personal details</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#39423A] transition hover:bg-[#F3F1EA] hover:text-[#1C241E]"
            >
              <LogOut className="h-4 w-4 shrink-0 text-[#5C665D]" />
              <span>Log out</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Private Health Space Callout */}
      <div className="p-4">
        <div className="relative overflow-hidden rounded-2xl border border-[#ECE8DE] bg-[#F4F2EB] p-4">
          {/* Subtle botanical leaf watermark */}
          <svg
            viewBox="0 0 80 80"
            className="pointer-events-none absolute -right-3 -top-2 h-16 w-16 text-[#8FA885]/30"
            fill="currentColor"
          >
            <path d="M58 10C40 12 28 26 24 44c16-4 30-16 34-34zm-16 34c-8 4-14 10-18 18 10-2 18-8 22-18h-4z" />
          </svg>
          <p className="font-serif-editorial text-[15px] font-semibold leading-snug text-[#1C241E]">
            Your health belongs
            <br />
            to you.
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#626B63]">
            One place for every chapter of your medical history.
          </p>
          <div className="mt-3.5 flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#355A3E]">
            <Lock className="h-3 w-3" />
            <span>PRIVATE HEALTH SPACE</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1C241E]/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
