import { CalendarDays, FileCheck, GraduationCap, Route, Search, type LucideIcon } from 'lucide-react';

type NavLink = {
  label: string;
  /** 휴대폰 아래쪽 메뉴에서 쓰는 짧은 이름 */
  shortLabel?: string;
  href: string;
  icon: LucideIcon;
  /** 이 메뉴 아래에 있는 화면 */
  children?: string[];
};

export const navLinks: NavLink[] = [
  {
    label: '내 졸업',
    href: '/dashboard',
    icon: GraduationCap,
    children: ['/dashboard/course/my', '/dashboard/graduation/upload', '/dashboard/graduation/requirements-guide'],
  },
  { label: '시간표', href: '/dashboard/timetable', icon: CalendarDays, children: ['/dashboard/timetable/[planId]'] },
  { label: '강의 찾기', shortLabel: '강의', href: '/dashboard/course/search', icon: Search },
  {
    label: '로드맵',
    href: '/dashboard/roadmap',
    icon: Route,
    children: ['/dashboard/roadmap/create', '/dashboard/roadmap/[slug]'],
  },
  { label: '확인서', href: '/dashboard/graduation/certificate-builder', icon: FileCheck },
];

export const isActiveNavLink = (link: NavLink, pathname: string) =>
  link.href === pathname || Boolean(link.children?.includes(pathname));
