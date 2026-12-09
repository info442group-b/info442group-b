import { Outlet } from "react-router-dom";

// Navigation now lives in AppHeader; each page renders its own <main>.
export default function Layout() {
  return <Outlet />;
}
