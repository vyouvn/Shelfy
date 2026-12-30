import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Username from '@/components/Username'
import SignOutButton from "@/components/SignOutButton";

export default function Navbar() {
  return (
    <div className="max-lg:collapse sticky top-0 z-1 bg-base-100 border-b-2 border-base-content/10 w-full rounded-md">
      <input id="navbar-1-toggle" className="peer hidden" type="checkbox" />
      <label htmlFor="navbar-1-toggle" className="fixed inset-0 hidden max-lg:peer-checked:block"></label>
      <div className="collapse-title navbar">
        <div className="navbar-start">
          <label htmlFor="navbar-1-toggle" className="btn btn-ghost lg:hidden">
            <svg aria-label="Menu" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h8m-8 6h16" />
            </svg>
          </label>
          <button className="btn btn-ghost text-xl">Shelfy
            <svg xmlns="http://www.w3.org/2000/svg" width="1.3em" height="1.3em" viewBox="0 0 20 20">
              <path fill="currentColor" d="m10.595 5.196l.446 1.371a4.1 4.1 0 0 1 1.441-.795c.59-.192 1.111-.3 1.582-.362l-.43-1.323a9.5 9.5 0 0 0-1.58.368a5.3 5.3 0 0 0-1.459.741m.927 2.855l.446 1.371a4.1 4.1 0 0 1 1.441-.795c.59-.192 1.111-.3 1.582-.362l-.43-1.323a9.5 9.5 0 0 0-1.58.368a5.2 5.2 0 0 0-1.459.741m.928 2.854l.446 1.371a4.1 4.1 0 0 1 1.441-.795c.59-.192 1.111-.3 1.582-.362l-.43-1.323a9.5 9.5 0 0 0-1.58.368a5.2 5.2 0 0 0-1.459.741m-7.062 2.172l.43 1.323a8.7 8.7 0 0 1 1.492-.636a4.1 4.1 0 0 1 1.633-.203l-.446-1.371a5.3 5.3 0 0 0-1.615.257a9.4 9.4 0 0 0-1.494.63M3.533 7.368l.43 1.323a9 9 0 0 1 1.492-.636a4.1 4.1 0 0 1 1.633-.203L6.643 6.48a5.3 5.3 0 0 0-1.616.258a9.4 9.4 0 0 0-1.494.63m.927 2.855l.43 1.323a8.7 8.7 0 0 1 1.492-.636a4.1 4.1 0 0 1 1.633-.203L7.57 9.335a5.3 5.3 0 0 0-1.615.257a9.4 9.4 0 0 0-1.495.631m6.604-8.813a5.26 5.26 0 0 0-3.053 2.559a5.26 5.26 0 0 0-3.973-.275C1.515 4.514.069 6.321.069 6.321l4.095 12.587c.126.387.646.477.878.143c.499-.719 1.46-1.658 3.257-2.242c1.718-.558 2.969.054 3.655.578c.272.208.662.06.762-.268c.252-.827.907-2.04 2.61-2.593c1.799-.585 3.129-.389 3.956-.1c.385.134.75-.242.625-.629L15.819 1.203s-2.232-.612-4.755.207m-.113 13.846a5.2 5.2 0 0 0-3.141.044c-1.251.406-2.127.949-2.699 1.404L1.866 6.722c.358-.358 1.187-1.042 2.662-1.521c1.389-.451 2.528-.065 3.279.378zm6.894-2.689c-.731-.032-1.759.044-3.01.451a5.2 5.2 0 0 0-2.567 1.81L9.124 5.151c.346-.8 1.04-1.782 2.43-2.233c1.474-.479 2.547-.413 3.047-.334z"></path>
            </svg>
          </button>
        </div>
        <div className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal font-semibold px-1 w-full">
            <li>
              <Link href="/">Feed</Link>
            </li>
            <li>
              <Link href="/">Dashboard</Link>
            </li>
            <li>
              <Link href="/books/add">Explore</Link>
            </li>
            <li>
              <Link href="/community">Community</Link>
            </li>
            <li>
              <Link href="/books">My Shelf</Link>
            </li>
          </ul>
          <label className="input">
            <svg className="h-[1em] opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <g
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2.5"
                fill="none"
                stroke="currentColor"
              >
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.3-4.3"></path>
              </g>
            </svg>
            <input type="search" className="grow" placeholder="Search for books" />
          </label>
        </div>
        <div className="navbar-end gap-2">
          <details className="dropdown dropdown-end">
            <summary className="btn btn-ghost btn-circle list-none">
              <div className="indicator">
                <span className="indicator-item badge badge-primary badge-xs rounded-full">
                  12
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="2em"
                  height="2em"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="currentColor"
                    d="M19 12.59V10c0-3.22-2.18-5.93-5.14-6.74C13.57 2.52 12.85 2 12 2s-1.56.52-1.86 1.26C7.18 4.08 5 6.79 5 10v2.59L3.29 14.3a1 1 0 0 0-.29.71v2c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-2c0-.27-.11-.52-.29-.71zM19 16H5v-.59l1.71-1.71a1 1 0 0 0 .29-.71v-3c0-2.76 2.24-5 5-5s5 2.24 5 5v3c0 .27.11.52.29.71L19 15.41zm-4.18 4H9.18c.41 1.17 1.51 2 2.82 2s2.41-.83 2.82-2"
                  />
                </svg>
              </div>
            </summary>
            <ul className="menu dropdown-content bg-base-100 border-2 border-base-content/10 rounded-lg z-50 w-64 p-2 shadow-lg">
              <li className="menu-title">Notifications</li>
              <li><a>Notification 1</a></li>
              <li><a>Notification 2</a></li>
            </ul>
          </details>

          <ThemeToggle />
          <div className="dropdown dropdown-end hover:cursor-pointer">
            <div tabIndex={0}>
              <div className="avatar avatar-placeholder">
                <div className="bg-neutral text-neutral-content w-10 rounded-full">
                  <span className="text-lg"><Username initialOnly /></span>
                </div>
              </div>
            </div>
            <ul tabIndex={-1} className="dropdown-content menu bg-base-100 rounded-lg z-1 w-52 p-2 gap-2 border border-base-content/10 shadow-sm">
              <li>
                <Link href="/profile">
                  <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16">
                    <path d="M0 0h16v16H0z" fill="none" />
                    <path fill="currentColor" d="M3 14s-1 0-1-1s1-4 6-4s6 3 6 4s-1 1-1 1zm5-6a3 3 0 1 0 0-6a3 3 0 0 0 0 6" />
                  </svg> My Profile
                </Link>
              </li>
              <li><SignOutButton /></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="collapse-content lg:hidden z-1">
        <ul className="menu">
          <li><button>Item 1</button></li>
          <li><button>Item 3</button></li>
        </ul>
      </div>
    </div>
  );
}
