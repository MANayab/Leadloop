import { AppShell } from "../components/app-shell";

export default function MorePage() {
  return (
    <AppShell active="more">
      <p className="eyebrow">WORKSPACE</p>
      <h1 className="heading">More</h1>
      <div className="empty-state mt-5">
        <p className="muted">Workspace settings will be added in a later milestone.</p>
      </div>
    </AppShell>
  );
}
