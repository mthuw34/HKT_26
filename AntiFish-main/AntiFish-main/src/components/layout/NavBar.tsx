import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";

const NavBar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-800 fixed w-full z-20 top-0 shadow-lg">
      <div className="max-w-7xl flex items-center justify-between mx-auto px-6 py-4">
        {/* Logo ZooZone */}
        <Link 
          to="/" 
          className="flex items-center space-x-3 hover:opacity-95 transition-opacity group"
          onClick={closeMenu}
        >
          <div className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md group-hover:shadow-emerald-500/30 group-hover:scale-105 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" className="h-10 w-10" aria-hidden="true">
              <defs>
                <linearGradient id="nav-zz-grad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="55%" stopColor="#22d3ee" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
                <linearGradient id="nav-zz-inner" x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0f172a" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
                </linearGradient>
              </defs>
              <path
                d="M32 4L54 12.5V30.5C54 44.8 44.5 55.6 32 60C19.5 55.6 10 44.8 10 30.5V12.5L32 4Z"
                fill="url(#nav-zz-grad)"
              />
              <path
                d="M32 8.2L50 15.2V30.3C50 42.3 42.2 51.3 32 55.2C21.8 51.3 14 42.3 14 30.3V15.2L32 8.2Z"
                fill="url(#nav-zz-inner)"
              />
              <ellipse cx="21.5" cy="27.5" rx="3.1" ry="4.1" transform="rotate(-18 21.5 27.5)" fill="url(#nav-zz-grad)" />
              <ellipse cx="28.3" cy="21.5" rx="3.2" ry="4.4" transform="rotate(-6 28.3 21.5)" fill="url(#nav-zz-grad)" />
              <ellipse cx="35.7" cy="21.5" rx="3.2" ry="4.4" transform="rotate(6 35.7 21.5)" fill="url(#nav-zz-grad)" />
              <ellipse cx="42.5" cy="27.5" rx="3.1" ry="4.1" transform="rotate(18 42.5 27.5)" fill="url(#nav-zz-grad)" />
              <path
                d="M32 29.2C26.2 29.2 21.6 34.4 21.6 39.2C21.6 42.5 24.1 44.6 27.4 44.2C29.1 44 30.5 43.4 32 43.4C33.5 43.4 34.9 44 36.6 44.2C39.9 44.6 42.4 42.5 42.4 39.2C42.4 34.4 37.8 29.2 32 29.2Z"
                fill="url(#nav-zz-grad)"
              />
              <path
                d="M28.2 34.2H35.8L28.4 40.3H36"
                stroke="#020617"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-white">
            Zoo<span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">Zone</span>
          </span>
        </Link>

        {/* Hamburger Menu Button */}
        <button
          onClick={toggleMenu}
          className="md:hidden flex flex-col space-y-1.5 focus:outline-none hover:opacity-75 transition-opacity p-2"
          aria-label="Mở hoặc đóng menu"
        >
          <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? 'rotate-45 translate-y-2' : ''}`}></span>
          <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? 'opacity-0' : ''}`}></span>
          <span className={`block w-6 h-0.5 bg-white transition-all duration-300 ${isOpen ? '-rotate-45 -translate-y-2' : ''}`}></span>
        </button>

        {/* Desktop Navigation */}
        <ul className="hidden md:flex flex-row items-center space-x-2">
          <li>
            <Link 
              to="/" 
              className={`py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                isActive('/') 
                  ? 'text-blue-400 bg-slate-800/50' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-800/30'
              }`}
            >
              Trang chủ
            </Link>
          </li>
          <li>
            <Link 
              to="/check" 
              className={`py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                isActive('/check') 
                  ? 'text-blue-400 bg-slate-800/50' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-800/30'
              }`}
            >
              Kiểm tra lừa đảo
            </Link>
          </li>
          <li>
            <Link 
              to="/tracker" 
              className={`py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                isActive('/tracker') 
                  ? 'text-blue-400 bg-slate-800/50' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-800/30'
              }`}
            >
              Kho lừa đảo
            </Link>
          </li>
          <li>
            <Link 
              to="/awareness" 
              className={`py-2 px-4 rounded-lg font-medium transition-all duration-200 ${
                isActive('/awareness') 
                  ? 'text-blue-400 bg-slate-800/50' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-800/30'
              }`}
            >
              Cảnh báo & Kiến thức
            </Link>
          </li>
        </ul>
      </div>

      {/* Mobile Navigation Menu */}
      <div
        className={`md:hidden bg-slate-800/95 backdrop-blur-sm border-t border-slate-700/50 transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
        }`}
      >
        <ul className="flex flex-col py-2">
          <li>
            <Link 
              to="/" 
              className={`py-3 px-6 block font-medium transition-all duration-200 ${
                isActive('/') 
                  ? 'text-blue-400 bg-slate-700/50 border-l-4 border-blue-400' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-700/30 hover:pl-8'
              }`}
              onClick={closeMenu}
            >
              Trang chủ
            </Link>
          </li>
          <li>
            <Link 
              to="/check" 
              className={`py-3 px-6 block font-medium transition-all duration-200 ${
                isActive('/check') 
                  ? 'text-blue-400 bg-slate-700/50 border-l-4 border-blue-400' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-700/30 hover:pl-8'
              }`}
              onClick={closeMenu}
            >
              Kiểm tra lừa đảo
            </Link>
          </li>
          <li>
            <Link 
              to="/tracker" 
              className={`py-3 px-6 block font-medium transition-all duration-200 ${
                isActive('/tracker') 
                  ? 'text-blue-400 bg-slate-700/50 border-l-4 border-blue-400' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-700/30 hover:pl-8'
              }`}
              onClick={closeMenu}
            >
              Kho lừa đảo
            </Link>
          </li>
          <li>
            <Link 
              to="/awareness" 
              className={`py-3 px-6 block font-medium transition-all duration-200 ${
                isActive('/awareness') 
                  ? 'text-blue-400 bg-slate-700/50 border-l-4 border-blue-400' 
                  : 'text-slate-300 hover:text-blue-400 hover:bg-slate-700/30 hover:pl-8'
              }`}
              onClick={closeMenu}
            >
              Cảnh báo & Kiến thức
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
};

export default NavBar;
