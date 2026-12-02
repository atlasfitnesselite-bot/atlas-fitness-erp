import { Suspense, lazy } from "react"
import { useAuthStore } from "@/store/useAuthStore"

const OwnerDashboard = lazy(() => import("./components/OwnerDashboard"))
const ManagerDashboard = lazy(() => import("./components/ManagerDashboard"))
const TrainerDashboard = lazy(() => import("./components/TrainerDashboard"))
const ReceptionDashboard = lazy(() => import("./components/ReceptionDashboard"))
const CafeDashboard = lazy(() => import("./components/CafeDashboard"))
const CleaningDashboard = lazy(() => import("./components/CleaningDashboard"))

export default function Dashboard() {
  const { hasRole } = useAuthStore()

  let content = (
    <div className="flex h-[80vh] items-center justify-center text-muted-foreground">
      No dashboard configuration found for your role.
    </div>
  )

  if (hasRole('OWNER')) content = <OwnerDashboard />
  else if (hasRole('MANAGER')) content = <ManagerDashboard />
  else if (hasRole('TRAINER')) content = <TrainerDashboard />
  else if (hasRole('RECEPTION')) content = <ReceptionDashboard />
  else if (hasRole('CAFE')) content = <CafeDashboard />
  else if (hasRole('CLEANING')) content = <CleaningDashboard />

  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted-foreground">Loading dashboard...</div>}>
      {content}
    </Suspense>
  )
}
