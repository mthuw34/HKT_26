import { Outlet } from 'react-router-dom';
import NavBar from './NavBar';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <NavBar />
      <main className="flex-1 pt-16">
        <Outlet />
      </main>
      <footer className="border-t border-white/5 py-8 text-center text-sm text-slate-500">
        <p>&copy; {new Date().getFullYear()} ZooZone &mdash; Bảo vệ bạn an toàn trước lừa đảo trực tuyến.</p>
      </footer>
    </div>
  );
}

