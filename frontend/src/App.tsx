import { Route, Routes, useLocation } from "react-router";
import { RequireAuth } from "./auth/AuthProvider";
import { AppLayout } from "./components/AppLayout";
import { rememberInitialLocation } from "./components/navigation";
import { BomPage } from "./pages/BomPage";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { MrpPage } from "./pages/MrpPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PlanPage } from "./pages/PlanPage";
import { ProposalsPage } from "./pages/ProposalsPage";

export function App() {
  rememberInitialLocation(useLocation().key);

  return (
    <Routes>
      <Route path="/logg-inn" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="forslag" element={<ProposalsPage />} />
          {/* Én rute for /mrp og /mrp/:vare (vedtak 6 i story 6.1). */}
          <Route path="mrp/:vare?" element={<MrpPage />} />
          <Route path="bom" element={<BomPage />} />
          <Route path="plan" element={<PlanPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
