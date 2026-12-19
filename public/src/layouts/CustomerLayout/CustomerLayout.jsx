import { Outlet } from "react-router-dom";
import CustomerFooter from "../Footer/CustomerFooter";
import CustomerHeader from "../Header/CustomerHeader";

export default function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-app-background">
      <CustomerHeader />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <CustomerFooter />
    </div>
  );
}
