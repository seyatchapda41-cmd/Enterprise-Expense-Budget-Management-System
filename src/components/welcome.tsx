export function WelcomeScreen({ children }: { children: React.ReactNode }) {
  return (
    <main className="welcome-screen">
      <div className="welcome-card">{children}</div>
    </main>
  );
}

export function DashboardWelcome({ role, name, detail }: { role: string; name: string; detail: string }) {
  return (
    <div className="dash-welcome">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{role}</p>
      <h1 className="mt-1 text-2xl font-semibold">Welcome, {name}</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">{detail}</p>
    </div>
  );
}
