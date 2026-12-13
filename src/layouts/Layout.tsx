import { Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-4 shadow bg-white">Header</header>
      <main className="flex-1 p-4">
        <Outlet />
      </main>
      <footer className="p-4 bg-gray-100 text-center">© 2025 RealEstate</footer>
    </div>
  );
}
